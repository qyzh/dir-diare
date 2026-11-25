import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { Calendar01Icon } from '@hugeicons/core-free-icons'
import { formatDate } from '@/lib/shared/utils'
import type { Post } from '@/lib/server/content/posts'
import type { ReactNode } from 'react'

interface JournalPostRowProps {
    post: Post
    tagsNode?: ReactNode
}

/**
 * Shared journal list row — used by home (`/`) and journal (`/w`).
 *
 * Hover/focus/active visuals live in `.journal-row` (global.css):
 * ordered-dither reveal and an accent tick, with no pointer tracking.
 * Pass `tagsNode` for the /w list; home omits it.
 */
export function JournalPostRow({ post, tagsNode }: JournalPostRowProps) {
    return (
        <article className="journal-row group relative block rounded-[3px] -mx-3 px-3 py-4 sm:-mx-4 sm:px-4 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-accent/50">
            <span aria-hidden className="journal-row-dither" />
            <div className="journal-row-content">
                <div className="flex items-center justify-between gap-4 text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]">
                    <span className="flex items-center gap-1.5 leading-none tracking-[0.1em] text-text-dim group-hover:text-accent group-focus-within:text-accent">
                        <HugeiconsIcon
                            icon={Calendar01Icon}
                            size={14}
                            className="-translate-y-[0.5px]"
                        />
                        <time dateTime={post.publishedAt}>
                            {formatDate(post.publishedAt)}
                        </time>
                    </span>
                    {tagsNode ? (
                        <div className="relative z-10">{tagsNode}</div>
                    ) : null}
                </div>
                <h2 className="text-2xl text-text-mid transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-within:text-accent">
                    <Link
                        href={`/w/${post.slug}`}
                        className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                    >
                        {post.title}
                    </Link>
                </h2>
                {post.summary && (
                    <p className="text-sm text-text-dim transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-text-main group-focus-within:text-text-main">
                        {post.summary}
                    </p>
                )}
            </div>
        </article>
    )
}
