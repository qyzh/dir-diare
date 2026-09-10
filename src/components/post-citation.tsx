import type { PostCitation } from '@/lib/citations'
import { normalizeCitations, formatAuthorsAPA } from '@/lib/citations'

interface PostCitationProps {
    citation: PostCitation | PostCitation[]
}

function lastName(author?: string): string {
    if (!author) return ''
    const trimmed = author.trim()
    if (trimmed.includes(',')) return trimmed.split(',')[0].trim().toLowerCase()
    const parts = trimmed.split(/\s+/).filter(Boolean)
    return (parts[parts.length - 1] || '').toLowerCase()
}

/**
 * Renders a citation block at the end of a post article.
 * Supports single citation or multiple sources in a numbered bibliographic list.
 * Styled to match the existing article aesthetic — muted, typographic, and unobtrusive.
 * APA-style formatting: authors inverted, title italicised, year in parentheses.
 */
export default function PostCitation({ citation }: PostCitationProps) {
    const raw = normalizeCitations(citation)
    if (raw.length === 0) return null

    const isSingle = raw.length === 1
    // APA: sort alphabetically by last name for multiple
    const citations = isSingle
        ? raw
        : [...raw].sort((a, b) => lastName(a.author).localeCompare(lastName(b.author)))

    return (
        <aside
            id="citation"
            className="my-8 px-6 py-5 border border-line bg-bg-card scroll-mt-24 target:border-accent target:ring-1 target:ring-accent/40 target:bg-bg-accent/5 transition-all duration-300"
            aria-label={isSingle ? 'Citation' : 'References'}
        >
            <div className="h-px bg-line mb-4" aria-hidden="true" />

            <div className="flex items-center justify-between mb-3">
                <p className="text-xs uppercase tracking-widest text-text-muted">
                    {isSingle ? 'Source' : 'References'}
                </p>
                {isSingle && (
                    <a
                        href="#cite-ref-1"
                        className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-dim hover:text-accent inline-flex items-center gap-1 transition-colors no-underline"
                        title="Jump back to manuscript reference"
                        aria-label="Back to manuscript reference"
                    >
                        <span>↩</span>
                        <span>Back to text</span>
                    </a>
                )}
            </div>

            <ol
                className={`space-y-4 ${isSingle ? 'list-none pl-0' : 'list-none pl-0'}`}
            >
                {citations.map((c, index) => {
                    const itemNum = index + 1
                    const itemId = `citation-${itemNum}`
                    const backRefId = `cite-ref-${itemNum}`

                    const authorDisplay = c.author
                        ? formatAuthorsAPA(c.author)
                        : ''
                    const yearDisplay = c.year ? `(${c.year})` : ''

                    return (
                        <li
                            key={index}
                            id={itemId}
                            className="scroll-mt-24 target:border-accent target:ring-1 target:ring-accent/40 target:bg-bg-accent/10 p-2 -mx-2 rounded transition-all duration-200"
                        >
                            <div className="flex items-start gap-2.5">
                                {!isSingle && (
                                    <span className="font-mono text-xs text-accent select-none shrink-0 pt-0.5 font-medium">
                                        [{itemNum}]
                                    </span>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-text-mid leading-relaxed">
                                        {authorDisplay && (
                                            <span>{authorDisplay}. </span>
                                        )}
                                        {yearDisplay && (
                                            <span>{yearDisplay}. </span>
                                        )}
                                        {c.title && (
                                            <em>{c.title}</em>
                                        )}
                                        {c.title && <span>. </span>}
                                        {c.publisher && (
                                            <span>{c.publisher}. </span>
                                        )}
                                    </p>

                                    {c.url && (
                                        <a
                                            href={c.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 text-xs text-text-dim underline underline-offset-2 hover:text-accent break-all mt-1"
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
                                                <line
                                                    x1="10"
                                                    y1="14"
                                                    x2="21"
                                                    y2="3"
                                                />
                                            </svg>
                                            {c.url}
                                        </a>
                                    )}

                                    {c.note && (
                                        <p className="text-xs text-text-muted mt-1.5 italic">
                                            {c.note}
                                        </p>
                                    )}
                                </div>
                                {!isSingle && (
                                    <a
                                        href={`#${backRefId}`}
                                        className="font-mono text-[9px] uppercase tracking-[0.12em] text-text-dim hover:text-accent inline-flex items-center gap-0.5 shrink-0 pt-0.5 transition-colors no-underline"
                                        title={`Back to reference [${itemNum}]`}
                                        aria-label={`Back to reference ${itemNum}`}
                                    >
                                        <span>↩</span>
                                    </a>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ol>
        </aside>
    )
}
