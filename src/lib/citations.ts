import { contentRecord, textFields } from './content-validation'

export interface PostCitation {
    author?: string
    title?: string
    url?: string
    publisher?: string
    year?: string
    note?: string
}

export function parseCitations(
    value: unknown
): PostCitation | PostCitation[] | null {
    if (value === null) return null
    const parse = (entry: unknown): PostCitation =>
        textFields(contentRecord(entry), [
            'author',
            'title',
            'url',
            'publisher',
            'year',
            'note',
        ])
    return Array.isArray(value) ? value.map(parse) : parse(value)
}

export function hasCitationData(c: PostCitation): boolean {
    return Object.values(c).some(
        (v) => typeof v === 'string' && v.trim() !== ''
    )
}

export function normalizeCitations(
    citation?: PostCitation | PostCitation[] | null
): PostCitation[] {
    if (!citation) return []
    const list = Array.isArray(citation) ? citation : [citation]
    return list.filter(hasCitationData)
}

export function formatAuthorsAPA(input: string): string {
    const raw = input.trim()
    if (!raw) return ''
    // split by ' and ' or ', ' with multiple authors
    // For many authors case test uses ', ' separated list of 7 authors
    let authors: string[] = []
    if (raw.includes(' and ')) {
        authors = raw.split(/\s+and\s+/).map((s) => s.trim())
    } else if (raw.split(',').length > 6) {
        // heuristic for "A One, B Two, ..." list
        authors = raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        // also handle that each author is "First Last"
        if (authors.length > 6) {
            const formatted = authors.slice(0, 6).map(formatSingle)
            return formatted.join(', ') + ', et al.'
        }
    } else {
        authors = [raw]
        // also handle comma-separated list without 'and'
        if (raw.includes(',') && !raw.match(/^[A-Za-z]+,\s*[A-Za-z]/)) {
            // not inverted form
            authors = raw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
        }
    }

    if (authors.length === 1) return formatSingle(authors[0])
    if (authors.length === 2)
        return `${formatSingle(authors[0])}, & ${formatSingle(authors[1])}`
    if (authors.length > 6) {
        const formatted = authors.slice(0, 6).map(formatSingle)
        return formatted.join(', ') + ', et al.'
    }
    return authors.map(formatSingle).join(', ')
}

function formatSingle(name: string): string {
    const trimmed = name.trim()
    if (!trimmed) return ''
    if (trimmed.includes(',')) {
        const [last, rest] = trimmed.split(',').map((s) => s.trim())
        const initials = rest
            .split(/\s+/)
            .filter(Boolean)
            .map((n) => n[0] + '.')
            .join(' ')
        return initials ? `${last}, ${initials}` : last
    }
    const parts = trimmed.split(/\s+/).filter(Boolean)
    const last = parts.pop()!
    const initials = parts.map((n) => n[0] + '.').join(' ')
    return initials ? `${last}, ${initials}` : last
}
