export interface PostCitation {
    author?: string
    title?: string
    url?: string
    publisher?: string
    year?: string
    note?: string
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
