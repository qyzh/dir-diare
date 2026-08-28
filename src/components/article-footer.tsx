import CopyUrlButton from './copyurl'
import KudosButton from './kudos-button'
import { getAllTags } from '@/lib/tags'
import ArticleTags from './article-tags'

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
        <footer className="space-y-5" role="contentinfo">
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
                    {hasTags && (
                        <ArticleTags tags={tags!} tagData={tagData} />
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
