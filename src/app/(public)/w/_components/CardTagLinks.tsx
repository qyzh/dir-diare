'use client'

import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { tagIcon } from '@/lib/shared/tag-icons'
import { toTagSlug } from '@/lib/shared/tag-slug'
import { tagBadgeBaseClass } from '@/lib/shared/tag-badge'
import type { Tag } from '@/lib/server/content/tags'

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
                        className={`${tagBadgeBaseClass} hover:animate-pulse group/tag cursor-pointer`}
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
                        <HugeiconsIcon
                            icon={Icon}
                            size={11}
                            strokeWidth={1.5}
                            className="shrink-0 block opacity-60 group-hover/tag:opacity-100 group-hover:opacity-100 transition-opacity duration-150"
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
