import { snapImageWidth } from './image-sizes'

const UPLOAD_PATH = /^\/api\/images\/([0-9a-f]{24})(?:[?#].*)?$/i
const UNSPLASH_HOST = 'images.unsplash.com'

type LoaderProps = { src: string; width: number; quality?: number }

/**
 * Custom next/image loader. Uploads go to our own resize route, Unsplash
 * photos to Unsplash's CDN, and everything else (pixel sprites in /public)
 * is served as-is. Nothing is sent through /_next/image.
 */
export default function imageLoader({ src, width, quality }: LoaderProps) {
    const upload = UPLOAD_PATH.exec(src)
    if (upload) return `/api/images/${upload[1]}?w=${snapImageWidth(width)}`

    if (/^https?:\/\//i.test(src)) {
        try {
            const url = new URL(src)
            if (url.hostname !== UNSPLASH_HOST) return src
            url.searchParams.delete('fm') // an explicit fm would beat auto=format
            url.searchParams.set('w', String(width))
            url.searchParams.set('q', String(quality ?? 75))
            url.searchParams.set('auto', 'format')
            url.searchParams.set('fit', 'max')
            return url.toString()
        } catch {
            return src
        }
    }

    // Local static file: no resampling. The w param only keeps Next from
    // warning that the loader ignores width.
    if (src.startsWith('/') && !src.includes('?')) return `${src}?w=${width}`
    return src
}
