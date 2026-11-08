import { imageUrl, type UploadedImage } from '../shared/image-formats'

export type ImageListItem = UploadedImage

export async function loadImageList(): Promise<ImageListItem[]> {
    const response = await fetch('/api/images')
    if (!response.ok)
        throw new Error('Failed to load images. Please try again.')
    const payload: unknown = await response.json()
    if (
        !payload ||
        typeof payload !== 'object' ||
        !('images' in payload) ||
        !Array.isArray(payload.images)
    ) {
        throw new Error('Invalid image list. Please try again.')
    }
    return payload.images.map((image: unknown) => {
        if (
            !image ||
            typeof image !== 'object' ||
            !('id' in image) ||
            typeof image.id !== 'string' ||
            !/^[a-f\d]{24}$/i.test(image.id)
        ) {
            throw new Error('Invalid image list. Please try again.')
        }
        const item = image as Record<string, unknown> & { id: string }
        return {
            id: item.id,
            url: imageUrl(item.id),
            filename:
                typeof item.filename === 'string' && item.filename
                    ? item.filename
                    : `image-${item.id}`,
            contentType:
                typeof item.contentType === 'string' ? item.contentType : '',
            size:
                typeof item.size === 'number' &&
                Number.isFinite(item.size) &&
                item.size >= 0
                    ? item.size
                    : 0,
            uploadDate:
                typeof item.uploadDate === 'string' ? item.uploadDate : '',
        }
    })
}
