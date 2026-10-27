import { GridFSBucket, MongoRuntimeError, ObjectId } from 'mongodb'
import { getDb } from './db-helpers'
import { prepareImageUpload } from './image-upload'

export { MAX_IMAGE_SIZE_BYTES } from './image-upload'

export const IMAGE_BUCKET_NAME = 'images'
export const ALLOWED_IMAGE_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
])

const EXTENSION_TO_MIME: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
}

type ImageFileDocument = {
    _id: ObjectId
    filename?: string
    length?: number
    uploadDate?: Date
    contentType?: string
    metadata?: {
        contentType?: string
    }
}

export type UploadedImage = {
    id: string
    filename: string
    contentType: string
    size: number
    uploadDate: string
}

export function isAllowedImageType(contentType: string): boolean {
    return ALLOWED_IMAGE_TYPES.has(contentType)
}

export function normalizeImageContentType(
    contentType: string,
    filename: string
): string | null {
    const normalizedType = contentType.trim().toLowerCase()
    if (normalizedType) {
        if (normalizedType === 'image/jpg') {
            return 'image/jpeg'
        }
        return isAllowedImageType(normalizedType) ? normalizedType : null
    }

    const extension = filename.trim().split('.').pop()?.toLowerCase() || ''
    const mapped = EXTENSION_TO_MIME[extension]
    return mapped || null
}

export function normalizeFilename(filename: string): string {
    const trimmed = filename.trim()
    if (!trimmed) {
        return 'upload-image'
    }
    return trimmed.replace(/[^\w.-]+/g, '-').replace(/-+/g, '-')
}

export function parseImageObjectId(value: string): ObjectId | null {
    if (!ObjectId.isValid(value)) {
        return null
    }
    return new ObjectId(value)
}

export async function uploadImageBuffer(
    buffer: Buffer,
    filename: string,
    contentType: string
): Promise<UploadedImage> {
    const prepared = await prepareImageUpload(buffer, filename, contentType)
    const db = await getDb()
    const bucket = new GridFSBucket(db, { bucketName: IMAGE_BUCKET_NAME })
    const normalizedFilename = normalizeFilename(prepared.filename)

    const uploadStream = bucket.openUploadStream(normalizedFilename, {
        metadata: { contentType: prepared.contentType },
    })

    await new Promise<void>((resolve, reject) => {
        uploadStream.on('error', reject)
        uploadStream.on('finish', () => resolve())
        uploadStream.end(prepared.buffer)
    })

    const fileId = uploadStream.id
    const objectId =
        typeof fileId === 'object' && fileId instanceof ObjectId
            ? fileId
            : new ObjectId(String(fileId))

    return {
        id: objectId.toString(),
        filename: normalizedFilename,
        contentType: prepared.contentType,
        size: prepared.buffer.length,
        uploadDate: new Date().toISOString(),
    }
}

export async function getImageFileById(
    imageId: ObjectId
): Promise<ImageFileDocument | null> {
    const db = await getDb()
    const fileDoc = await db
        .collection<ImageFileDocument>(`${IMAGE_BUCKET_NAME}.files`)
        .findOne({ _id: imageId })
    return fileDoc
}

export async function listImages(): Promise<UploadedImage[]> {
    const db = await getDb()
    const files = await db
        .collection<ImageFileDocument>(`${IMAGE_BUCKET_NAME}.files`)
        .find({})
        .sort({ uploadDate: -1 })
        .toArray()
    return files.map((f) => ({
        id: f._id.toString(),
        filename: f.filename || f.metadata?.contentType || 'image',
        contentType: f.contentType || f.metadata?.contentType || '',
        size: f.length || 0,
        uploadDate: f.uploadDate
            ? f.uploadDate.toISOString()
            : new Date().toISOString(),
    }))
}

export async function deleteImage(imageId: ObjectId): Promise<boolean> {
    const db = await getDb()
    const bucket = new GridFSBucket(db, { bucketName: IMAGE_BUCKET_NAME })
    try {
        await bucket.delete(imageId)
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

export async function openImageDownloadStream(imageId: ObjectId) {
    const db = await getDb()
    const bucket = new GridFSBucket(db, { bucketName: IMAGE_BUCKET_NAME })
    return bucket.openDownloadStream(imageId)
}
