import 'server-only'

import sharp from 'sharp'
import {
    MAX_IMAGE_SIZE_BYTES,
    MIME_BY_FORMAT,
    type ImageMeta,
} from '../../shared/image-formats'

export { MAX_IMAGE_SIZE_BYTES }
export const MAX_IMAGE_PIXELS = 40_000_000
export const MAX_IMAGE_DIMENSION = 12_000

export class ImageUploadError extends Error {}

// libvips does not decode APNG animation. Reject it rather than flattening it.
function isAnimatedPng(buffer: Buffer): boolean {
    if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
        return false
    for (let offset = 8; offset + 12 <= buffer.length;) {
        const length = buffer.readUInt32BE(offset)
        const type = buffer.toString('ascii', offset + 4, offset + 8)
        if (type === 'acTL') return true
        offset += 12 + length
    }
    return false
}

const BLUR_WIDTH = 16

/**
 * Display size (after EXIF rotation; one frame for animations) plus a tiny
 * WebP placeholder. The placeholder is best effort and simply omitted when it
 * cannot be made.
 */
export async function describeImage(buffer: Buffer): Promise<ImageMeta> {
    const probe = sharp(buffer, {
        animated: true,
        limitInputPixels: MAX_IMAGE_PIXELS,
    })
    const info = await probe.metadata()
    const oriented = info.autoOrient
    const width = oriented?.width ?? info.width ?? 0
    const height =
        (info.pages || 1) > 1
            ? info.pageHeight || info.height || 0
            : (oriented?.height ?? info.height ?? 0)
    try {
        const blur = await sharp(buffer, {
            limitInputPixels: MAX_IMAGE_PIXELS,
        })
            .autoOrient()
            .resize({ width: BLUR_WIDTH })
            .webp({ quality: 40 })
            .toBuffer()
        return {
            width,
            height,
            blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
        }
    } catch {
        return { width, height }
    }
}

export function assertImageSize(size: number) {
    if (!size) throw new ImageUploadError('Image file cannot be empty')
    if (size > MAX_IMAGE_SIZE_BYTES)
        throw new ImageUploadError('Image exceeds 5MB limit')
}

export async function prepareImageUpload(
    buffer: Buffer,
    filename: string,
    contentType: string
) {
    assertImageSize(buffer.length)

    try {
        const image = sharp(buffer, {
            animated: true,
            limitInputPixels: MAX_IMAGE_PIXELS,
            failOn: 'warning',
        }).timeout({ seconds: 10 })
        const metadata = await image.metadata()
        const detectedType = MIME_BY_FORMAT[metadata.format || '']
        if (!detectedType)
            throw new ImageUploadError('Unsupported image content')
        if (detectedType !== contentType)
            throw new ImageUploadError(
                'Image content does not match its file type'
            )

        const width = metadata.width || 0
        const height = metadata.pageHeight || metadata.height || 0
        const frames = metadata.pages || 1
        if (
            !width ||
            !height ||
            width > MAX_IMAGE_DIMENSION ||
            height > MAX_IMAGE_DIMENSION ||
            width * height * frames > MAX_IMAGE_PIXELS
        )
            throw new ImageUploadError(
                'Image exceeds the 12000px dimension or 40-million-pixel decoding limit (including animation frames)'
            )
        if (isAnimatedPng(buffer))
            throw new ImageUploadError(
                'Animated PNG is not supported; use animated GIF or WebP'
            )

        // Decode every frame even when retaining the original: metadata alone
        // cannot detect truncated or corrupt pixel data.
        if (
            frames > 1 ||
            metadata.format === 'gif' ||
            metadata.format === 'webp' ||
            metadata.depth !== 'uchar'
        ) {
            await image.stats()
            return {
                buffer,
                filename,
                contentType: detectedType,
                ...(await describeImage(buffer)),
            }
        }

        const compressed = await image
            .autoOrient()
            .keepIccProfile()
            .webp({
                quality: 85,
                lossless: metadata.format === 'png',
                exact: true,
                effort: 4,
            })
            .toBuffer()

        if (compressed.length >= buffer.length)
            return {
                buffer,
                filename,
                contentType: detectedType,
                ...(await describeImage(buffer)),
            }

        const stem = filename.replace(/\.[^.]*$/, '') || 'upload-image'
        return {
            buffer: compressed,
            filename: `${stem}.webp`,
            contentType: 'image/webp',
            ...(await describeImage(compressed)),
        }
    } catch (error) {
        if (error instanceof ImageUploadError) throw error
        throw new ImageUploadError(
            'Image cannot be decoded safely; it may be corrupt or exceed the decoding limits'
        )
    }
}
