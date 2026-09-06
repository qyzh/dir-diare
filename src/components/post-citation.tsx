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
            id="citation"
            className="my-8 px-6 py-5 border border-line bg-bg-card scroll-mt-24 target:border-accent target:ring-1 target:ring-accent/40 target:bg-bg-accent/5 transition-all duration-300"
            aria-label="Citation"
        >
            <div className="h-px bg-line mb-4" aria-hidden="true" />

            <div className="flex items-center justify-between mb-2">
                <p className="text-xs uppercase tracking-widest text-text-muted">
                    Source
                </p>
                <a
                    href="#cite-ref-citation"
                    className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-dim hover:text-accent inline-flex items-center gap-1 transition-colors no-underline"
                    title="Jump back to manuscript reference"
                    aria-label="Back to manuscript reference"
                >
                    <span>↩</span>
                    <span>Back to text</span>
                </a>
            </div>

            {bibLine.length > 1 && (
                <p className="text-sm text-text-mid leading-relaxed">
                    {bibLine}
                </p>
            )}

            {citation.url && (
                <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-text-dim underline underline-offset-2 hover:text-accent break-all"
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
                <p className="text-xs text-text-muted mt-2 italic">
                    {citation.note}
                </p>
            )}
        </aside>
    )
}
