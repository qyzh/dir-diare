import Link from 'next/link'
import Image from 'next/image'

import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { formatDate } from '@/lib/utils'
import type { RelatedPost } from '@/lib/posts'

export default function RelatedPosts({ posts }: { posts: RelatedPost[] }) {
    if (posts.length === 0) return null

    return (
        <section
            className="border border-line"
            aria-labelledby="related-posts-heading"
        >
            {/* Section header */}
            <div className="flex items-center gap-3 border-b border-line">
                <span className="flex w-12 shrink-0 self-stretch items-center justify-center border-r border-line py-2">
                    <Image
                        src="/images/dircampfire.png"
                        alt=""
                        width={28}
                        height={33}
                        className="h-[33px] w-7 object-contain [image-rendering:pixelated]"
                        aria-hidden
                    />
                </span>
                <div className="flex items-center justify-between py-2">
                    <h4
                        id="related-posts-heading"
                        className="font-serif tracking-widest uppercase text-text-dim"
                    >
                        Related Posts
                    </h4>
                </div>
            </div>

            {/* Card grid */}
            <ul className="grid grid-cols-1 divide-y divide-line">
                {posts.map((post, i) => (
                    <li key={post.slug}>
                        <Link
                            href={`/w/${post.slug}`}
                            className="group flex flex-col p-4
                                       hover:bg-bg-card
                                       transition-all duration-200 ease-out"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-start gap-1.5">
                                    <h3 className="font-body text-xl text-text-mid leading-snug line-clamp-2 group-hover:text-accent-strong transition-colors duration-150">
                                        {post.title}
                                    </h3>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <time
                                        dateTime={post.publishedAt}
                                        className="font-body text-sm text-accent tabular-nums"
                                    >
                                        {formatDate(post.publishedAt)}
                                    </time>
                                </div>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
