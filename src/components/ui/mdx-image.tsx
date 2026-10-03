'use client'

import Image from 'next/image'

type ImageProps = {
    src?: string
    alt?: string
    model?: 'blueprint' | 'wsketch' | 'oldsketch' | 'blackboard'
    size?: 'small' | 'medium' | 'large' | 'hero' | 'thumbnail'
    className?: string
    width?: number
    height?: number
    priority?: boolean
    quality?: number
}

function normalizeImageSrc(src: string): string {
    const trimmed = src.trim()
    if (!trimmed) return trimmed
    if (trimmed.startsWith('api/images/')) return `/${trimmed}`
    if (trimmed.startsWith('images/')) return `/${trimmed}`
    const canBeLocalUpload =
        trimmed.startsWith('/api/images/') || trimmed.includes('/api/images/')
    if (!canBeLocalUpload) return trimmed
    try {
        const parsed = new URL(trimmed)
        const isLocalhost =
            parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
        if (isLocalhost && parsed.pathname.startsWith('/api/images/')) {
            return `${parsed.pathname}${parsed.search}${parsed.hash}`
        }
    } catch {
        // keep relative
    }
    return trimmed
}

export default function AttractiveImage({
    src,
    alt,
    width,
    height,
    priority,
    quality,
}: ImageProps) {
    if (typeof src !== 'string' || !src.trim()) return null
    const normalizedSrc = normalizeImageSrc(src)

    const hasDims = Boolean(width && height)

    const imgClass =
        'block max-w-full h-auto w-full rounded-xl origin-center will-change-transform ' +
        'transition-[transform,box-shadow,filter] duration-700 ease-in-out ' +
        'group-hover:scale-[1.02] group-hover:shadow-xl group-hover:brightness-105'

    return (
        <figure className="my-8 flex w-full max-w-full flex-col items-center sm:-mx-12 sm:w-[calc(100%+6rem)] sm:max-w-[92vw] sm:shrink-0">
            <div className="group relative flex w-full max-w-none justify-center">
                {hasDims ? (
                    <Image
                        src={normalizedSrc}
                        alt={alt || ''}
                        width={width!}
                        height={height!}
                        priority={priority}
                        quality={quality}
                        className={imgClass}
                        style={{
                            maxWidth: `min(100%, ${width}px)`,
                            height: 'auto',
                        }}
                    />
                ) : (
                    <Image
                        src={normalizedSrc}
                        alt={alt || ''}
                        width={1600}
                        height={1200}
                        priority={priority}
                        quality={quality}
                        sizes="(max-width: 768px) 92vw, 900px"
                        className={imgClass}
                        style={{
                            width: '100%',
                            height: 'auto',
                            maxWidth: '100%',
                        }}
                    />
                )}
            </div>
            {alt && (
                <figcaption className="mt-2 text-sm text-center text-text-mid">
                    {alt}
                </figcaption>
            )}
        </figure>
    )
}

export { normalizeImageSrc }
