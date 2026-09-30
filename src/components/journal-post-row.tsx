'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { Calendar01Icon } from '@hugeicons/core-free-icons'
import { formatDate } from '@/lib/utils'
import type { Post } from '@/lib/posts'
import type { ReactNode } from 'react'

interface JournalPostRowProps {
    post: Post
    tagsNode?: ReactNode
}

/**
 * Shared journal list row — used by home (`/`) and journal (`/w`).
 *
 * Hover/focus/active visuals live in `.journal-row` (global.css):
 * dot-dither + grain wash, cursor-following spotlight, sheen sweep,
 * accent tick, soft content shift.
 * Pass `tagsNode` for the /w list; home omits it.
 */
export function JournalPostRow({ post, tagsNode }: JournalPostRowProps) {
    const ref = useRef<HTMLAnchorElement>(null)

    return (
        <Link
            ref={ref}
            href={`/w/${post.slug}`}
            onMouseMove={(e) => {
                const el = ref.current
                if (!el) return
                const rect = el.getBoundingClientRect()
                el.style.setProperty('--mx', `${e.clientX - rect.left}px`)
                el.style.setProperty('--my', `${e.clientY - rect.top}px`)
            }}
            className="journal-row group block rounded-[3px] -mx-3 px-3 py-4 sm:-mx-4 sm:px-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
        >
            <span aria-hidden className="journal-row-grain" />
            <span aria-hidden className="journal-row-spot" />
            <span aria-hidden className="journal-row-sheen" />
            <span className="journal-row-content">
                <span className="flex items-center justify-between gap-4 text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]">
                    <span className="flex items-center gap-1.5 leading-none tracking-[0.1em] text-neutral-500 group-hover:text-accent">
                        <HugeiconsIcon
                            icon={Calendar01Icon}
                            size={14}
                            className="-translate-y-[0.5px]"
                        />
                        <span>{formatDate(post.publishedAt)}</span>
                    </span>
                    {tagsNode}
                </span>
                <h2 className="text-2xl text-neutral-400 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent">
                    {post.title}
                </h2>
                {post.summary && (
                    <p className="text-sm text-neutral-500 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-text-mid">
                        {post.summary}
                    </p>
                )}
            </span>
        </Link>
    )
}
