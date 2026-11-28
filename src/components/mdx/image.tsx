'use client'

import { ManagedImage } from '@/components/ui/managed-image'
import { imageSizesFor, resolveImageOptions } from '@/lib/shared/mdx-image'

type ImageProps = {
    src?: string
    alt?: string
    /** Width mode: normal (text column), wide (outflow) or full (edge to edge). */
    span?: string
    /** Visible caption. Without it (and without a span) `alt` is shown, as before. */
    caption?: string
    /** Markdown title; `"wide | caption"` is a shortcut for span and caption. */
    title?: string
    className?: string
    width?: number
    height?: number
    priority?: boolean
    quality?: number
    // Stamped on upload images by rehypeImageMeta (lib/shared/mdx.ts).
    naturalWidth?: number | string
    naturalHeight?: number | string
    blurDataURL?: string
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
    title,
    span: spanProp,
    caption: captionProp,
    width,
    height,
    priority,
    quality,
    naturalWidth,
    naturalHeight,
    blurDataURL,
}: ImageProps) {
    if (typeof src !== 'string' || !src.trim()) return null
    const normalizedSrc = normalizeImageSrc(src)

    const hasDims = Boolean(width && height)
    const { span, caption } = resolveImageOptions({
        span: spanProp,
        caption: captionProp,
        title,
        alt,
    })
    // Fit (a pixel cap from width+height) only applies to the text column.
    const fit = span === 'normal' && hasDims

    // Real size from storage when known, so the box does not jump on load.
    const knownWidth = Number(naturalWidth) || 1600
    const knownHeight = Number(naturalHeight) || 1200

    const imgClass = 'block h-auto max-w-full'

    return (
        <figure
            data-span={span}
            className={
                span === 'normal'
                    ? `mdx-figure my-8 grid w-full max-w-full justify-start${fit ? ' mdx-figure--fit' : ''}`
                    : `mdx-figure mdx-figure--${span} grid shrink-0 justify-start`
            }
        >
            <div
                className={`mdx-plate relative flex justify-center ${fit ? 'w-fit max-w-full' : 'w-full'}`}
            >
                {fit ? (
                    <ManagedImage
                        src={normalizedSrc}
                        alt={alt || ''}
                        blurDataURL={blurDataURL}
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
                    <ManagedImage
                        src={normalizedSrc}
                        alt={alt || ''}
                        width={hasDims ? width! : knownWidth}
                        height={hasDims ? height! : knownHeight}
                        blurDataURL={blurDataURL}
                        priority={priority}
                        quality={quality}
                        sizes={imageSizesFor(span, false)}
                        className={imgClass}
                        style={{
                            width: '100%',
                            height: 'auto',
                            maxWidth: '100%',
                        }}
                    />
                )}
            </div>
            {caption && (
                <figcaption className="mdx-figure__caption">
                    {caption}
                </figcaption>
            )}
        </figure>
    )
}

export { normalizeImageSrc }
