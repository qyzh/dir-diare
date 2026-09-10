import Link from 'next/link'
import Image from 'next/image'

import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { formatDate } from '@/lib/utils'
import type { RelatedPost } from '@/lib/posts'

export default function RelatedPosts({ posts }: { posts: RelatedPost[] }) {
    if (posts.length === 0) return null

    return (
        <section className="mb-5" aria-labelledby="related-posts-heading">
            {/* Section header */}
            <div className="flex items-center gap-3 mb-5">
                <span>
                    <Image
                        src="/images/dircampfire.png"
                        alt=""
                        width={28}
                        height={33}
                        className="h-9 w-9 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                        aria-hidden
                    />
                </span>
                <h3
                    id="related-posts-heading"
                    className="font-serif text-sm tracking-widest uppercase text-text-dim "
                >
                    Related Posts
                </h3>
                <span
                    className="flex-1 border-t border-line border-dashed"
                    aria-hidden="true"
                />
                <span className="font-body text-xs text-text-muted tabular-nums ">
                    {posts.length}
                </span>
            </div>

            {/* Card grid */}
            <ul className="grid grid-cols-1 gap-3">
                {posts.map((post, i) => (
                    <li key={post.slug}>
                        <Link
                            href={`/w/${post.slug}`}
                            className="group flex flex-col gap-2 p-4 border-neutral-700/20 border border-dashed border-neutral-500 
                                       hover:border-accent/40 hover:-translate-y-0.5
                                       transition-all duration-200 ease-out
                                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                        >
                            {/* Index badge + date row */}
                            <div className="flex items-center justify-between gap-2">
                                <span
                                    className="font-serif text-[10px] tracking-widest text-accent/70
                                               group-hover:text-accent transition-colors duration-150"
                                    aria-hidden="true"
                                >
                                    #{String(i + 1).padStart(2, '0')}
                                </span>
                                <time
                                    dateTime={post.publishedAt}
                                    className="font-body text-[11px] text-text-muted tabular-nums"
                                >
                                    {formatDate(post.publishedAt)}
                                </time>
                            </div>

                            {/* Title + chevron */}
                            <div className="flex items-start gap-1.5">
                                <HugeiconsIcon
                                    icon={ArrowRight01Icon}
                                    size={14}
                                    className="shrink-0 mt-[2px] text-text-muted group-hover:text-accent transition-colors duration-150"
                                />
                                <p className="font-body text-sm text-text-mid leading-snug line-clamp-2 group-hover:text-text-bright transition-colors duration-150">
                                    {post.title}
                                </p>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
