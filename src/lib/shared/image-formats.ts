/**
 * Client-safe facts about Uploaded images: the accepted formats, the size
 * limit, and where an image is served from. Server-only storage lives in
 * `images.ts`; the sharp pipeline lives in `image-upload.ts`.
 */

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024

const IMAGE_FORMATS = {
    jpeg: { mime: 'image/jpeg', extensions: ['jpg', 'jpeg'] },
    png: { mime: 'image/png', extensions: ['png'] },
    webp: { mime: 'image/webp', extensions: ['webp'] },
    gif: { mime: 'image/gif', extensions: ['gif'] },
} as const

/** Maps the format name sharp reports to its MIME type. */
export const MIME_BY_FORMAT: Record<string, string> = Object.fromEntries(
    Object.entries(IMAGE_FORMATS).map(([format, { mime }]) => [format, mime])
)

const ALLOWED_MIME_TYPES = new Set(Object.values(MIME_BY_FORMAT))
const MIME_BY_EXTENSION = new Map(
    Object.values(IMAGE_FORMATS).flatMap(({ mime, extensions }) =>
        extensions.map((extension): [string, string] => [extension, mime])
    )
)

export const ALLOWED_MIME_LIST = [...ALLOWED_MIME_TYPES].join(', ')

export type UploadedImage = {
    id: string
    url: string
    filename: string
    contentType: string
    size: number
    uploadDate: string
}

/** The one place that knows where an Uploaded image is served from. */
export function imageUrl(id: string): string {
    return `/api/images/${id}`
}

/** Size and blur placeholder stored with an upload (absent on old uploads). */
export type ImageMeta = {
    width: number
    height: number
    blurDataURL?: string
}

const UPLOAD_SRC =
    /^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)?\/?api\/images\/([0-9a-f]{24})(?:[?#].*)?$/i

/** The upload id an image src points at, or null for any other src. */
export function uploadImageId(src: string): string | null {
    return UPLOAD_SRC.exec(src.trim())?.[1] ?? null
}

/** Returns the canonical MIME type, or null when the format is not accepted. */
export function normalizeImageContentType(
    contentType: string,
    filename: string
): string | null {
    const declared = contentType.trim().toLowerCase()
    if (declared) {
        const canonical = declared === 'image/jpg' ? 'image/jpeg' : declared
        return ALLOWED_MIME_TYPES.has(canonical) ? canonical : null
    }
    const extension = filename.trim().split('.').pop()?.toLowerCase() || ''
    return MIME_BY_EXTENSION.get(extension) ?? null
}
