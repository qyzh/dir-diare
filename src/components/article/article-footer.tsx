import type { ReactNode } from 'react'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import type { ShareStorySource } from '@/lib/shared/share-source'
import KudosButton from './kudos-button'
import ShareStoryButton from '../share/share-story'
import ArticleTags from './article-tags'

interface ArticleFooterProps {
    /** Optional tags */
    tags?: string[]
    /** Back link href (default '/w') */
    backHref?: string
    /** Back link label (default 'Back to journal') */
    backLabel?: string
    /** Post slug — if set, renders a KudosButton */
    slug?: string
    /** Initial kudos count */
    kudos?: number
    share: Extract<ShareStorySource, { kind: 'post' }>
    /** What to read next, e.g. related posts; sits between the actions and the back link. */
    children?: ReactNode
}

/**
 * The end of an entry, in the order a reader uses it: the post's tags and
 * actions first, then where to read next (`children`), then the way back.
 * Left aligned, like the rest of the page.
 */
export default function ArticleFooter({
    tags,
    backHref = '/w',
    backLabel = 'Back to journal',
    slug,
    kudos = 0,
    share,
    children,
}: ArticleFooterProps) {
    const hasTags = tags && tags.length > 0
    const hasActions = Boolean(slug || share)

    return (
        <footer>
            {(hasTags || hasActions) && (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    {hasTags ? (
                        <ArticleTags tags={tags!} />
                    ) : (
                        <span aria-hidden="true" />
                    )}

                    {hasActions && (
                        <div className="ml-auto flex shrink-0 items-center gap-3">
                            {slug && (
                                <KudosButton slug={slug} initialCount={kudos} />
                            )}
                            <ShareStoryButton quiet {...share} />
                        </div>
                    )}
                </div>
            )}

            {children ? <div className="mt-8">{children}</div> : null}

            <Link
                href={backHref}
                className="group mt-4 -ml-1 inline-flex min-h-11 items-center gap-2 pr-3 pl-1 text-[13px] leading-none text-text-dim transition-colors duration-200 hover:text-text-main focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:outline-none"
            >
                <HugeiconsIcon
                    icon={ArrowLeft01Icon}
                    size={14}
                    strokeWidth={1.5}
                    className="size-(--icon-md) shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                />
                <span>{backLabel}</span>
            </Link>
        </footer>
    )
}
