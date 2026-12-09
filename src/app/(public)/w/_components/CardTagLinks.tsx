import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { tagIcon } from '@/lib/shared/tag-icons'
import { toSlug } from '@/lib/shared/slug'
import { tagBadgeBaseClass } from '@/lib/shared/tag-badge'
import type { Tag } from '@/lib/server/content/tags'

interface CardTagLinksProps {
    tags: string[]
    tagData: Tag[]
}

export default function CardTagLinks({ tags, tagData }: CardTagLinksProps) {
    if (tags.length === 0) return null
    return (
        <span className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => {
                const meta = tagData.find((t) => t.name === tag)
                const Icon = tagIcon(meta?.icon)
                const href = `/w/tags/${meta?.slug || toSlug(tag)}`
                return (
                    <Link
                        key={tag}
                        href={href}
                        className={`${tagBadgeBaseClass} relative z-10 hover:animate-pulse group/tag`}
                    >
                        <HugeiconsIcon
                            icon={Icon}
                            size={12}
                            strokeWidth={1.5}
                            className="size-(--icon-sm) shrink-0 block opacity-60 group-hover/tag:opacity-100 group-hover:opacity-100 transition-opacity duration-150"
                        />
                        <span className="leading-none -translate-y-[0.5px]">
                            {tag}
                        </span>
                    </Link>
                )
            })}
        </span>
    )
}
