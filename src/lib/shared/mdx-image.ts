/**
 * Pure helpers for MDX image width modes and captions. Shared by the public
 * image component and the admin editor, so keep this file framework-free.
 */

export const IMAGE_SPANS = ['normal', 'wide', 'full'] as const
export type ImageSpan = (typeof IMAGE_SPANS)[number]

const TITLE_SHORTCUT = /^(normal|wide|outflow|full)?\s*(?:\|\s*([\s\S]*))?$/i

/** 'outflow' → 'wide'; case-insensitive, trimmed; unknown/undefined → 'normal'. */
export function normalizeImageSpan(value: unknown): ImageSpan {
    if (typeof value !== 'string') return 'normal'
    const key = value.trim().toLowerCase()
    if (key === 'wide' || key === 'outflow') return 'wide'
    if (key === 'full') return 'full'
    return 'normal'
}

/**
 * Parses the Markdown title shortcut `"[span] [| caption]"`. Returns null when
 * the title is not a shortcut (no keyword and no `|`), so plain titles such as
 * "a sunset" or "wide open fields" stay ignored.
 */
export function parseImageTitle(
    title: unknown
): { span?: ImageSpan; caption?: string } | null {
    if (typeof title !== 'string') return null
    const match = TITLE_SHORTCUT.exec(title.trim())
    if (!match) return null
    const [, keyword, caption] = match
    if (keyword === undefined && caption === undefined) return null
    const result: { span?: ImageSpan; caption?: string } = {}
    if (keyword !== undefined) result.span = normalizeImageSpan(keyword)
    if (caption !== undefined) result.caption = caption.trim()
    return result
}

/**
 * The span and caption to render. An image is explicit when it carries a
 * `caption` or `span` prop or a shortcut title; explicit images show only a
 * deliberate caption. Anything else is legacy and keeps showing `alt`, so
 * existing posts render unchanged.
 */
export function resolveImageOptions(input: {
    span?: unknown
    caption?: unknown
    title?: unknown
    alt?: unknown
}): { span: ImageSpan; caption: string | undefined } {
    const parsed = parseImageTitle(input.title)
    const hasCaptionProp = input.caption != null
    const hasSpanProp = input.span != null

    const span = hasSpanProp
        ? normalizeImageSpan(input.span)
        : (parsed?.span ?? 'normal')

    if (!hasCaptionProp && !hasSpanProp && !parsed) {
        const alt = typeof input.alt === 'string' && input.alt ? input.alt : ''
        return { span, caption: alt || undefined }
    }

    const raw = hasCaptionProp ? String(input.caption) : parsed?.caption
    const caption = raw?.trim()
    return { span, caption: caption || undefined }
}

// Below 768px the column is 100vw minus two --page-gutter (20px to 32px a
// side); 40px is the smallest pair, so the hint never undershoots.
const SIZES_NORMAL = '(min-width: 768px) 704px, calc(100vw - 40px)'
const SIZES_WIDE = '(min-width: 1136px) 1040px, 92vw'
const SIZES_FULL = '100vw'

/** `sizes` attribute per mode. `fit` (normal with width+height) has none. */
export function imageSizesFor(
    span: ImageSpan,
    fit: boolean
): string | undefined {
    if (fit) return undefined
    if (span === 'wide') return SIZES_WIDE
    if (span === 'full') return SIZES_FULL
    return SIZES_NORMAL
}

function collapse(text: string): string {
    return text.replace(/\s+/g, ' ').trim()
}

/** Markdown for the editor, with the keyword always written. */
export function buildImageMarkdown(input: {
    url: string
    alt: string
    span: ImageSpan
    caption?: string
}): string {
    const alt = collapse(input.alt).replace(/[\\[\]]/g, '\\$&')
    const caption = collapse(input.caption ?? '')
    const title = (caption ? `${input.span} | ${caption}` : input.span).replace(
        /[\\"]/g,
        '\\$&'
    )
    const url = /[\s()]/.test(input.url) ? `<${input.url}>` : input.url
    return `\n\n![${alt}](${url} "${title}")\n\n`
}

/** JSX snippet for the toolbar. JSX attribute strings have no escapes. */
export function imageJsxSnippet(span: ImageSpan, caption?: string): string {
    const text = collapse(caption ?? '')
    let attr: string
    if (!text.includes('"')) attr = `"${text}"`
    else if (!text.includes("'")) attr = `'${text}'`
    else attr = `"${text.replace(/"/g, '”')}"`
    return `\n<Image src="" alt="" caption=${attr} span="${span}" />\n`
}
