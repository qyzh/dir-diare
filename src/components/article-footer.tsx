import Link from 'next/link'
import { tagIcon } from '@/lib/tag-icons'
import CopyUrlButton from './copyurl'
import KudosButton from './kudos-button'
import { getAllTags } from '@/lib/tags'
import { ArrowLeftBox } from 'pixelarticons/react'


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
    const year = new Date().getFullYear()
    const tagData = tags && tags.length > 0 ? await getAllTags() : []

    return (
        <footer className="mt-10 pt-6" role="contentinfo">
            <div>
        <div className="flex justify-between items-center py-2">
                {tags && tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => {
                            const meta = tagData.find((t) => t.name === tag)
                            const Icon = meta ? tagIcon(meta.icon) : null
                            return (
                                <Link
                                    key={tag}
                                    href={`/w/tags/${tag.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`}
                                    className="border border-neutral-700 px-2 py-1 leading-none text-sm text-neutral-400 hover:text-neutral-200 hover:border-neutral-500 transition-colors duration-200 inline-flex items-center gap-[5px]"
                                >
                                    {Icon && <Icon width={12} height={12} className="-translate-y-[0.5px]" />}
                                    {tag}
                                </Link>
                            )
                        })}
                    </div>
                )}
                    <div className="flex items-center gap-2">
                        {slug && <KudosButton slug={slug} initialCount={kudos} />}
                        {copyUrl && <CopyUrlButton url={copyUrl} />}
                    </div>
                </div>
            </div>
        </footer>
    )
}
