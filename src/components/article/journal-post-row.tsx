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
 * Shared journal list row — used by home (`/`), journal (`/w`), and tags (`/w/tags/[tag]`).
 *
 * Hover/focus/active visuals live in `.post-row` / `.post-list` (global.css):
 * a pure-CSS constellation hairline trace along the bottom edge, a blooming
 * diamond node beside the title, and quiet sibling dimming.
 * Pass `tagsNode` for the /w list; home omits it.
 */
export function JournalPostRow({ post, tagsNode }: JournalPostRowProps) {
    return (
        <article className="post-row group relative block -mx-3 px-3 py-4 sm:-mx-4 sm:px-4 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-accent/50">
            <div className="post-row-content">
                <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="post-row-date flex items-center gap-1.5 leading-none tracking-[0.1em] text-text-dim">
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
                <div className="mt-1 flex items-baseline justify-between gap-4">
                    <div className="post-row-title-wrap flex min-w-0 items-start">
                        <span aria-hidden className="post-row-diamond" />
                        <h2 className="post-row-title text-2xl text-text-mid">
                            <Link
                                href={`/w/${post.slug}`}
                                className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                            >
                                {post.title}
                            </Link>
                        </h2>
                    </div>
                    <span
                        aria-hidden
                        className="post-row-cue shrink-0 font-body text-sm text-accent"
                    >
                        →
                    </span>
                </div>
                {post.summary && (
                    <p className="post-row-summary text-sm text-text-dim">
                        {post.summary}
                    </p>
                )}
            </div>
        </article>
    )
}
