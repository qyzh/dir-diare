import Image from 'next/image'
import Link from 'next/link'
import { formatDate } from '@/lib/shared/utils'
import { toSlug } from '@/lib/shared/slug'
import type { RelatedPost } from '@/lib/server/content/posts'

/**
 * The tags a related post has in common with the post being read, as slugs.
 * Falls back to all of the related post's tags when the current ones are
 * unknown.
 */
export function sharedTags(post: RelatedPost, current?: string[]): string[] {
    const own = [...new Set((post.tags ?? []).map(toSlug).filter(Boolean))]
    if (!current) return own
    const wanted = new Set(current.map(toSlug))
    return own.filter((tag) => wanted.has(tag))
}

/**
 * The shell line shown above the list, e.g. `grep -lE 'opini|bacotan' ~/w/*`.
 * It is what the query really is: posts that carry any of these tags.
 */
export function relatedCommand(tags?: string[]): string {
    const slugs = [...new Set((tags ?? []).map(toSlug).filter(Boolean))]
    if (slugs.length === 0) return 'ls -t ~/w'
    if (slugs.length === 1) return `grep -l ${slugs[0]} ~/w/*`
    return `grep -lE '${slugs.join('|')}' ~/w/*`
}

interface RelatedPostsProps {
    posts: RelatedPost[]
    /** Tags of the post being read; they become the listing command. */
    tags?: string[]
}

/**
 * "More like this", at the foot of a journal post. A handwritten note and
 * arrow introduce the list and the campfire sprite is its lamp, as the page's
 * own sprite is on the header. Rows share the journal list's dither hover.
 */
export default function RelatedPosts({ posts, tags }: RelatedPostsProps) {
    if (posts.length === 0) return null

    return (
        <section
            className="relative pt-(--space-section)"
            aria-labelledby="related-posts-heading"
        >
            <Image
                src="/images/dircampfire.png"
                alt=""
                aria-hidden
                width={41}
                height={48}
                className="pointer-events-none absolute top-6 right-3 h-12 w-[41px] object-contain select-none [image-rendering:pixelated] [filter:drop-shadow(0_0_12px_rgb(196_170_126/0.45))]"
            />
            {/* A few hand-drawn strokes: the fire is lit. The box ends just
                past the last stroke (x 110), so it hangs 20px into the gutter,
                no more than the narrowest --page-gutter. */}
            <svg
                aria-hidden
                viewBox="0 0 112 100"
                className="pointer-events-none absolute top-[-2px] -right-5 h-[100px] w-[112px] overflow-visible fill-none stroke-accent stroke-[1.6] opacity-85 [stroke-linecap:round]"
            >
                <path d="M60 5C61 11 59 15 60 21" />
                <path d="M29 15C33 20 37 24 42 29" />
                <path d="M91 15C87 20 83 24 78 29" />
                <path d="M11 49C19 49 26 50 34 51" />
                <path d="M109 49C101 49 94 50 86 51" />
            </svg>
            <h2
                id="related-posts-heading"
                className="absolute top-[0.79em] left-0 origin-left -rotate-[2.5deg] text-hand-lg leading-none text-accent/85"
                style={{ fontFamily: 'var(--font-reenie-beanie), cursive' }}
            >
                more like this
            </h2>
            {/* The arrow runs from the note down to the first row. */}
            <svg
                aria-hidden
                viewBox="0 0 70 44"
                className="pointer-events-none absolute top-[1.5em] left-[3.29em] h-[1.57em] w-[2.5em] text-hand-lg fill-none stroke-accent stroke-[1.6] opacity-85 [stroke-linecap:round] [stroke-linejoin:round]"
            >
                <path d="M4 4C26 2 46 12 52 34" />
                <path d="M45 27L52 36L60 27" />
            </svg>

            <div className="flex h-6 items-center justify-between gap-4 border-b border-dashed border-line text-[13px] text-text-dim md:h-8">
                <p aria-hidden className="min-w-0 truncate">
                    <span className="text-accent">$</span>{' '}
                    {relatedCommand(tags)}
                </p>
                <p className="shrink-0">
                    {posts.length} {posts.length === 1 ? 'post' : 'posts'}
                </p>
            </div>

            <ul>
                {posts.map((post) => {
                    const shared = sharedTags(post, tags)
                    return (
                        <li
                            key={post.slug}
                            className="border-b border-dashed border-line"
                        >
                            <Link
                                href={`/w/${post.slug}`}
                                className="journal-row group -mx-3 flex min-h-[72px] items-center px-3 focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:outline-none md:-mx-4 md:min-h-16 md:px-4"
                            >
                                <span
                                    aria-hidden
                                    className="journal-row-dither"
                                />
                                <span className="journal-row-content w-full py-3">
                                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 md:grid md:grid-cols-[7.25rem_minmax(0,1fr)_auto] md:items-center">
                                        <time
                                            dateTime={post.publishedAt}
                                            className="order-1 text-xs whitespace-nowrap text-text-dim tabular-nums transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-visible:text-accent md:order-none md:text-[13px]"
                                        >
                                            {formatDate(post.publishedAt)}
                                        </time>
                                        <h3 className="order-3 basis-full font-serif text-[19px] leading-[1.15] text-text-mid transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-visible:text-accent md:order-none md:basis-auto md:text-[21px]">
                                            {post.title}
                                        </h3>
                                        {shared.length > 0 ? (
                                            <span className="order-2 text-xs text-text-dim md:order-none md:justify-self-end">
                                                {shared.join(', ')}
                                            </span>
                                        ) : null}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
