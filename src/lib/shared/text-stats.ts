/** Words in a piece of writing, counted between runs of whitespace. */
export function wordCount(text: string): number {
    const trimmed = text.trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
}
