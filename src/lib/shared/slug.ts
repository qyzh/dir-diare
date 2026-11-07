/** The longest slug any content kind makes from text. */
export const MAX_SLUG_LENGTH = 64

/**
 * The one rule for turning a title or name into a URL segment: accents
 * dropped, lowercase, every run of other characters a single dash, no dash
 * at either end, at most 64 characters. Tag slugs, project suggestions and new
 * post addresses all use it, so a preview always matches what is stored.
 * Returns '' when the text has no letters or digits.
 */
export function toSlug(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, MAX_SLUG_LENGTH)
        .replace(/-+$/, '')
}
