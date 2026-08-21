import Link from 'next/link'
import { tagIcon } from '@/lib/tag-icons'
import CopyUrlButton from './copyurl'
import KudosButton from './kudos-button'
import { getAllTags } from '@/lib/tags'

interface ArticleFooterProps {
    /** Optional published date string */
    publishedAt?: string
    /** Optional tags */
    tags?: string[]
    /** Back link href (default '/w') */
    backHref?: string
    /** Back link label (default 'back to journal') */
    backLabel?: string
    /** If set, renders a CopyUrlButton after the back link */
    copyUrl?: string
    /** Post slug — if set, renders a KudosButton */
    slug?: string
    /** Initial kudos count */
    kudos?: number
}

export default async function ArticleFooter({
    publishedAt,
    tags,
    backHref = '/w',
    backLabel = 'back to journal',
    copyUrl,
    slug,
    kudos = 0,
}: ArticleFooterProps) {
    const tagData = tags && tags.length > 0 ? await getAllTags() : []
    const hasTags = tags && tags.length > 0
    const hasActions = slug || copyUrl

    return (
        <footer className="mt-12 space-y-5" role="contentinfo">
            {/* Divider */}
            {(hasTags || hasActions) && (
                <div className="flex items-center gap-3">
                    <span
                        className="font-serif text-xs tracking-widest text-text-muted select-none"
                        aria-hidden="true"
                    >
                        ///
                    </span>
                    <span
                        className="flex-1 border-t border-line border-dashed"
                        aria-hidden="true"
                    />
                </div>
            )}

            {/* Tags + Actions row */}
            {(hasTags || hasActions) && (
                <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Tag badges */}
                    {hasTags && (
                        <div
                            className="flex flex-wrap gap-2"
                            aria-label="Post tags"
                        >
                            {tags!.map((tag) => {
                                const meta = tagData.find((t) => t.name === tag)
                                const Icon = meta ? tagIcon(meta.icon) : null
                                const tagSlug = tag
                                    .toLowerCase()
                                    .replace(/\s+/g, '-')
                                    .replace(/[^a-z0-9-]/g, '')
                                return (
                                    <Link
                                        key={tag}
                                        href={`/w/tags/${tagSlug}`}
                                        className={[
                                            'group inline-flex items-center gap-1.5',
                                            'px-2.5 py-1',
                                            'font-body text-[11px] tracking-wide',
                                            'border border-dashed border-neutral-700',
                                            'text-neutral-400',
                                            'hover:border-neutral-500 hover:text-neutral-200',
                                            'transition-colors duration-200',
                                            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500',
                                        ].join(' ')}
                                    >
                                        {Icon && (
                                            <Icon
                                                width={11}
                                                height={11}
                                                className="opacity-50 group-hover:opacity-100 transition-opacity duration-150"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span>{tag}</span>
                                    </Link>
                                )
                            })}
                        </div>
                    )}

                    {/* Action buttons */}
                    {hasActions && (
                        <div className="flex items-center gap-2 ml-auto">
                            {slug && (
                                <KudosButton slug={slug} initialCount={kudos} />
                            )}
                            {copyUrl && <CopyUrlButton url={copyUrl} />}
                        </div>
                    )}
                </div>
            )}
        </footer>
    )
}
