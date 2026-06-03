import type { PostCitation } from '@/lib/posts'

interface PostCitationProps {
    citation: PostCitation
}

function hasCitationData(c: PostCitation): boolean {
    return Object.values(c).some((v) => v && v.trim() !== '')
}

/**
 * Renders a citation block at the end of a post article.
 * Only displayed when the post's citation object contains at least one non-empty field.
 * Styled to match the existing article aesthetic — muted, typographic, and unobtrusive.
 */
export default function PostCitation({ citation }: PostCitationProps) {
    if (!hasCitationData(citation)) return null

    // Build the bibliographic line
    const parts: string[] = []
    if (citation.author) parts.push(citation.author)
    if (citation.title) parts.push(`"${citation.title}"`)
    if (citation.publisher) parts.push(citation.publisher)
    if (citation.year) parts.push(citation.year)
    const bibLine = parts.join('. ') + (parts.length > 0 ? '.' : '')

    return (
        <aside
            className="journal-article-citation"
            aria-label="Citation"
        >
            <div className="journal-article-citation-rule" aria-hidden="true" />

            <p className="journal-article-citation-label">Source</p>

            {bibLine.length > 1 && (
                <p className="journal-article-citation-bib">{bibLine}</p>
            )}

            {citation.url && (
                <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="journal-article-citation-url"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    {citation.url}
                </a>
            )}

            {citation.note && (
                <p className="journal-article-citation-note">{citation.note}</p>
            )}
        </aside>
    )
}
