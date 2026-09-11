import Link from 'next/link'
import CopyUrlButton from './copyurl'
import KudosButton from './kudos-button'
import { getAllTags } from '@/lib/tags'
import ArticleTags from './article-tags'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeftDoubleIcon } from '@hugeicons/core-free-icons'

interface ArticleFooterProps {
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
    tags,
    backHref = '/w',
    backLabel = 'back to journal',
    copyUrl,
    slug,
    kudos = 0,
}: ArticleFooterProps) {
    const tagData = tags && tags.length > 0 ? await getAllTags() : []
    const hasTags = tags && tags.length > 0
    const hasActions = Boolean(slug || copyUrl)

    return (
        <footer
            className="mt-8 border-t border-line pt-8 space-y-7"
            role="contentinfo"
            aria-label="Article footer"
        >
            {/* Tags + actions — asymmetrical, flat, no shadow */}
            {(hasTags || hasActions) && (
                <div className="flex flex-wrap items-start justify-between gap-6 gap-y-4">
                    {hasTags ? (
                        <ArticleTags tags={tags!} tagData={tagData} />
                    ) : (
                        <span aria-hidden="true" />
                    )}

                    {hasActions && (
                        <div className="flex items-center gap-2 ml-auto shrink-0">
                            {slug && (
                                <KudosButton slug={slug} initialCount={kudos} />
                            )}
                            {copyUrl && <CopyUrlButton url={copyUrl} />}
                        </div>
                    )}
                </div>
            )}

            <div className="flex items-center justify-between gap-4">
                <Link
                    href={backHref}
                    className="group inline-flex items-center gap-2 font-body text-[11px] tracking-[0.08em] uppercase text-text-muted hover:text-text-main transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-0"
                >
                    <HugeiconsIcon
                        icon={ArrowLeftDoubleIcon}
                        size={14}
                        strokeWidth={1.5}
                        className="shrink-0 opacity-60 group-hover:opacity-100 transition-opacity duration-200"
                        aria-hidden="true"
                    />
                    <span>{backLabel}</span>
                </Link>

                <span
                    className="hidden sm:inline font-body text-[10px] tracking-wide text-text-dim select-none"
                    aria-hidden="true"
                >
                    dir-diare
                </span>
            </div>
        </footer>
    )
}
