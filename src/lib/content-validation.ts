export class ContentValidationError extends Error {}

/** The request is well-formed but clashes with existing content (HTTP 409). */
export class ContentConflictError extends Error {}

export function contentRecord(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new ContentValidationError('Content must be an object')
    return value as Record<string, unknown>
}

export function requiredText(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim())
        throw new ContentValidationError(
            `${field} is required and must be text`
        )
    return value
}

export function textFields<K extends string>(
    body: Record<string, unknown>,
    keys: readonly K[]
): Partial<Record<K, string>> {
    const result: Partial<Record<K, string>> = {}
    for (const key of keys) {
        if (body[key] === undefined) continue
        if (typeof body[key] !== 'string')
            throw new ContentValidationError(`${key} must be text`)
        result[key] = body[key]
    }
    return result
}

export function contentDate(value: unknown, field: string): string {
    const date = requiredText(value, field)
    const day = date.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/)?.[1]
    if (
        !day ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) !== day
    )
        throw new ContentValidationError(`${field} must be a valid date`)
    return date
}

export function contentTags(value: unknown): string[] {
    if (!Array.isArray(value) || value.some((tag) => typeof tag !== 'string'))
        throw new ContentValidationError('tags must be a list of text values')
    return [...new Set(value.map((tag) => tag.trim()).filter(Boolean))]
}

export function contentSlug(value: unknown): string {
    const slug = requiredText(value, 'slug').trim()
    if (slug === '.' || slug === '..' || /[/?#%\\\s]/.test(slug))
        throw new ContentValidationError(
            'slug must be a single URL path segment'
        )
    return slug
}
