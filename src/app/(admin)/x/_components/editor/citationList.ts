import { hasCitationData, type PostCitation } from '@/lib/shared/citations'

/** What a post stores: nothing, one source, or several. */
export type StoredCitation = PostCitation | PostCitation[]

/** Stored value to the list the form edits. No sources is an empty list. */
export function toCitationList(
    value: StoredCitation | null | undefined
): PostCitation[] {
    if (!value) return []
    return Array.isArray(value) ? value : [value]
}

/**
 * The list back to the stored value: nothing when no entry has data, one
 * entry as an object, otherwise an array. A blank entry stays in the array
 * while another has data, so `<Cite n>` numbers don't shift under a card
 * that is still being filled in.
 */
export function fromCitationList(
    list: PostCitation[]
): StoredCitation | undefined {
    if (!list.some(hasCitationData)) return undefined
    return list.length === 1 ? list[0] : list
}

/** The marker that points at the source at `index` (0-based) in the text. */
export function citeSnippet(index: number, count: number): string {
    return count === 1 ? '<Cite />' : `<Cite n={${index + 1}} />`
}

function hostOf(url: string): string {
    const text = url.trim()
    if (!text) return ''
    try {
        return new URL(text).host
    } catch {
        // A half-typed address like "example.com/page" has no scheme yet.
        try {
            const host = new URL(`https://${text}`).host
            return host.includes('.') ? host : ''
        } catch {
            return ''
        }
    }
}

/** One line for a folded card: "Author — Title (Year)", else the URL host. */
export function citationSummary(c: PostCitation): string {
    const who = [c.author, c.title]
        .map((part) => part?.trim() ?? '')
        .filter(Boolean)
        .join(' — ')
    if (who) {
        const year = c.year?.trim()
        return year ? `${who} (${year})` : who
    }
    return hostOf(c.url ?? '') || 'Untitled source'
}
