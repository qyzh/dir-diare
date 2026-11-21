import 'server-only'

import { unstable_cache } from 'next/cache'
import { GridFSBucket, MongoRuntimeError, ObjectId } from 'mongodb'
import { getDb } from './db-helpers'
import {
    ALLOWED_MIME_LIST,
    imageUrl,
    normalizeImageContentType,
    type ImageMeta,
    type UploadedImage,
    uploadImageId,
} from '../../shared/image-formats'
import {
    ImageUploadError,
    MAX_IMAGE_SIZE_BYTES,
    assertImageSize,
    prepareImageUpload,
} from './image-upload'
import { resizeImageBuffer, type ResizedImage } from './image-resize'

export type { UploadedImage } from '../../shared/image-formats'
export { ImageUploadError } from './image-upload'

const IMAGE_BUCKET_NAME = 'images'

/** Cache tag for image metadata reads; revalidated on upload and delete. */
export const IMAGES_CACHE_TAG = 'images'

type ImageFileDocument = {
    _id: ObjectId
    filename?: string
    length?: number
    uploadDate?: Date
    contentType?: string
    metadata?: {
        contentType?: string
        width?: number
        height?: number
        blurDataURL?: string
    }
}

const contentTypeOf = (file: ImageFileDocument) =>
    file.contentType || file.metadata?.contentType || ''

const filesCollection = async () =>
    (await getDb()).collection<ImageFileDocument>(`${IMAGE_BUCKET_NAME}.files`)

const bucket = async () =>
    new GridFSBucket(await getDb(), { bucketName: IMAGE_BUCKET_NAME })

function normalizeFilename(filename: string): string {
    const trimmed = filename.trim()
    if (!trimmed) {
        return 'upload-image'
    }
    return trimmed.replace(/[^\w.-]+/g, '-').replace(/-+/g, '-')
}

export function parseImageObjectId(value: string): ObjectId | null {
    return ObjectId.isValid(value) ? new ObjectId(value) : null
}

/**
 * Validates, optimizes and stores one form-data file entry. Every rejection
 * is an `ImageUploadError`; nothing reaches storage until the bytes pass.
 */
export async function acceptImageUpload(
    entry: unknown
): Promise<UploadedImage> {
    if (
        !entry ||
        typeof entry === 'string' ||
        typeof (entry as File).arrayBuffer !== 'function'
    )
        throw new ImageUploadError('Image file is required in "file" field')
    const file = entry as File

    assertImageSize(file.size)
    const contentType = normalizeImageContentType(file.type || '', file.name)
    if (!contentType)
        throw new ImageUploadError(
            `Unsupported image type: ${file.type || 'unknown'}. Allowed: ${ALLOWED_MIME_LIST}`
        )

    const prepared = await prepareImageUpload(
        Buffer.from(await file.arrayBuffer()),
        file.name,
        contentType
    )
    const filename = normalizeFilename(prepared.filename)
    const uploadStream = (await bucket()).openUploadStream(filename, {
        metadata: {
            contentType: prepared.contentType,
            width: prepared.width,
            height: prepared.height,
            ...(prepared.blurDataURL
                ? { blurDataURL: prepared.blurDataURL }
                : {}),
        },
    })

    await new Promise<void>((resolve, reject) => {
        uploadStream.on('error', reject)
        uploadStream.on('finish', () => resolve())
        uploadStream.end(prepared.buffer)
    })

    const id = String(uploadStream.id)
    return {
        id,
        url: imageUrl(id),
        filename,
        contentType: prepared.contentType,
        size: prepared.buffer.length,
        uploadDate: new Date().toISOString(),
    }
}

export async function listImages(): Promise<UploadedImage[]> {
    const files = await (
        await filesCollection()
    )
        .find({})
        .sort({ uploadDate: -1 })
        .toArray()
    return files.map((f) => {
        const id = f._id.toString()
        return {
            id,
            url: imageUrl(id),
            filename: f.filename || f.metadata?.contentType || 'image',
            contentType: contentTypeOf(f),
            size: f.length || 0,
            uploadDate: f.uploadDate
                ? f.uploadDate.toISOString()
                : new Date().toISOString(),
        }
    })
}

/** Opens a stored image for serving, or returns null when it does not exist. */
export async function openImage(imageId: ObjectId) {
    const file = await (await filesCollection()).findOne({ _id: imageId })
    if (!file) return null
    return {
        contentType: contentTypeOf(file) || 'application/octet-stream',
        length: file.length,
        stream: (await bucket()).openDownloadStream(imageId),
    }
}

/** Reads a stored image and resizes it; null when it does not exist. */
export async function resizeStoredImage(
    imageId: ObjectId,
    width: number
): Promise<ResizedImage | null> {
    const image = await openImage(imageId)
    if (!image) return null
    if ((image.length ?? 0) > MAX_IMAGE_SIZE_BYTES) {
        image.stream.destroy()
        throw new ImageUploadError('Stored image exceeds the 5MB limit')
    }
    const chunks: Buffer[] = []
    for await (const chunk of image.stream) chunks.push(chunk as Buffer)
    return resizeImageBuffer(Buffer.concat(chunks), image.contentType, width)
}

const readImageMeta = unstable_cache(
    async (id: string): Promise<ImageMeta | null> => {
        const imageId = parseImageObjectId(id)
        if (!imageId) return null
        const file = await (await filesCollection()).findOne({ _id: imageId })
        const meta = file?.metadata
        if (!meta?.width || !meta.height) return null
        return {
            width: meta.width,
            height: meta.height,
            ...(meta.blurDataURL ? { blurDataURL: meta.blurDataURL } : {}),
        }
    },
    ['image-meta'],
    { tags: [IMAGES_CACHE_TAG], revalidate: 3600 }
)

/**
 * Size and blur placeholder of an upload, or null when unknown (old upload,
 * missing file, storage trouble). Rendering must never fail over this.
 */
export async function getImageMeta(id: string): Promise<ImageMeta | null> {
    try {
        return await readImageMeta(id)
    } catch (error) {
        console.error('Failed to read image metadata', error)
        return null
    }
}

/** `getImageMeta` for an image src; null when the src is not an upload. */
export async function getImageMetaForSrc(
    src: string | null | undefined
): Promise<ImageMeta | null> {
    const id = src ? uploadImageId(src) : null
    return id ? getImageMeta(id) : null
}

export async function deleteImage(imageId: ObjectId): Promise<boolean> {
    try {
        await (await bucket()).delete(imageId)
        return true
    } catch (error) {
        // The driver has no dedicated GridFS missing-file error type.
        if (
            error instanceof MongoRuntimeError &&
            error.message === `File not found for id ${imageId}`
        )
            return false
        throw error
    }
}
