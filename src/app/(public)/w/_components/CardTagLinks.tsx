'use client'

import { useRouter } from 'next/navigation'
import { tagIcon } from '@/lib/tag-icons'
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
                const Icon = meta ? tagIcon(meta.icon) : null
                const href = `/w/tags/${tag
                    .toLowerCase()
                    .replace(/\s+/g, '-')
                    .replace(/[^a-z0-9-]/g, '')}`
                return (
                    <span
                        key={tag}
                        role="link"
                        tabIndex={0}
                        className="inline-flex items-center gap-1 border border-dashed border-line px-2 py-0.5 leading-none text-xs text-text-muted cursor-pointer group-hover:border-accent group-hover:text-accent"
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
                        {Icon && (
                            <Icon
                                width={11}
                                height={11}
                                className="-translate-y-[0.5px]"
                            />
                        )}
                        {tag}
                    </span>
                )
            })}
        </span>
    )
}
