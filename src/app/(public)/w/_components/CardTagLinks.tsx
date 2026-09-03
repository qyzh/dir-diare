'use client'

import { useRouter } from 'next/navigation'
import { tagIcon } from '@/lib/tag-icons'
import { toTagSlug } from '@/lib/tag-slug'
import { tagBadgeBaseClass } from '@/lib/tag-badge'
import type { Tag } from '@/lib/tags'

interface CardTagLinksProps {
    tags: string[]
    tagData: Tag[]
}

export default function CardTagLinks({ tags, tagData }: CardTagLinksProps) {
    const router = useRouter()
    if (tags.length === 0) return null
    return (
        <span
            className="flex flex-wrap items-center gap-1.5"
            onClick={(e) => e.preventDefault()}
        >
            {tags.map((tag) => {
                const meta = tagData.find((t) => t.name === tag)
                const Icon = tagIcon(meta?.icon)
                const href = `/w/tags/${toTagSlug(tag)}`
                return (
                    <span
                        key={tag}
                        role="link"
                        tabIndex={0}
                        className={`${tagBadgeBaseClass} group/tag cursor-pointer`}
                        onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            router.push(href)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.stopPropagation()
                                e.preventDefault()
                                router.push(href)
                            }
                        }}
                    >
                        <Icon
                            width={11}
                            height={11}
                            className="shrink-0 block opacity-60 group-hover/tag:opacity-100 group-hover:opacity-100 transition-opacity duration-150"
                            aria-hidden="true"
                        />
                        <span className="leading-none -translate-y-[0.5px]">
                            {tag}
                        </span>
                    </span>
                )
            })}
        </span>
    )
}
