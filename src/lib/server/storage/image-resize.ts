import 'server-only'

import sharp from 'sharp'
import { MAX_IMAGE_PIXELS } from './image-upload'

export type ResizedImage = { buffer: Buffer; contentType: string }

/**
 * Resizes stored bytes to `width` as WebP. GIFs and animated images come back
 * untouched so animation is never flattened.
 */
export async function resizeImageBuffer(
    buffer: Buffer,
    contentType: string,
    width: number
): Promise<ResizedImage> {
    if (contentType === 'image/gif') return { buffer, contentType }
    const image = sharp(buffer, {
        animated: true,
        limitInputPixels: MAX_IMAGE_PIXELS,
        failOn: 'error',
    }).timeout({ seconds: 10 })
    const { pages } = await image.metadata()
    if ((pages || 1) > 1) return { buffer, contentType }

    const resized = await image
        .autoOrient()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer()
    return { buffer: resized, contentType: 'image/webp' }
}
