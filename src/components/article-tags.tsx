import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { tagIcon } from '@/lib/tag-icons'
import { toTagSlug } from '@/lib/tag-slug'
import { tagBadgeBaseClass } from '@/lib/tag-badge'
import type { Tag } from '@/lib/tags'

export { tagBadgeBaseClass } from '@/lib/tag-badge'

interface ArticleTagProps {
    tag: string
    meta?: Tag
}

export function ArticleTag({ tag, meta }: ArticleTagProps) {
    const Icon = tagIcon(meta?.icon)
    const href = `/w/tags/${toTagSlug(tag)}`

    return (
        <Link href={href} className={tagBadgeBaseClass}>
            <HugeiconsIcon
                icon={Icon}
                size={11}
                strokeWidth={2}
                className="shrink-0 block opacity-60 group-hover:opacity-100 transition-opacity duration-150"
            />
            <span className="leading-none text-md -translate-y-[0.5px]">
                {tag}
            </span>
        </Link>
    )
}

export interface ArticleTagsProps {
    tags: string[]
    tagData?: Tag[]
    className?: string
    'aria-label'?: string
}

export default function ArticleTags({
    tags,
    tagData = [],
    className,
    'aria-label': ariaLabel = 'Post tags',
}: ArticleTagsProps) {
    if (!tags || tags.length === 0) return null

    return (
        <div
            className={className ?? 'flex flex-wrap gap-2'}
            aria-label={ariaLabel}
        >
            {tags.map((tag) => {
                const meta = tagData.find((t) => t.name === tag)
                return <ArticleTag key={tag} tag={tag} meta={meta} />
            })}
        </div>
    )
}
