import Link from 'next/link'
import { toTagSlug } from '@/lib/shared/tag-slug'

export interface ArticleTagsProps {
    tags: string[]
    className?: string
    'aria-label'?: string
}

/** A pixel folder, drawn on a 17x13 grid: the post is filed in these. */
function PixelFolder() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 17 13"
            className="h-[13px] w-[17px] shrink-0 [shape-rendering:crispEdges]"
        >
            <path className="fill-accent-dim" d="M0 0h6v2h11v2H0z" />
            <path className="fill-accent" d="M0 4h17v9H0z" />
            <path className="fill-accent-bright" d="M0 4h17v1H0z" />
        </svg>
    )
}

/**
 * A post's tags as the folders it is filed in, like an `ls` listing:
 * `opini/  bacotan/`. Each is a link to that tag's page.
 */
export default function ArticleTags({
    tags,
    className,
    'aria-label': ariaLabel = 'Post tags',
}: ArticleTagsProps) {
    if (!tags || tags.length === 0) return null

    return (
        <nav
            aria-label={ariaLabel}
            className={
                className ?? 'flex items-center gap-3 text-[13px] leading-none'
            }
        >
            <PixelFolder />
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {tags.map((tag) => (
                    <li key={tag}>
                        <Link
                            href={`/w/tags/${toTagSlug(tag)}`}
                            title={tag}
                            className="-my-2 py-2 text-accent transition-colors duration-200 hover:text-accent-bright hover:underline hover:decoration-dashed hover:underline-offset-4 focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:outline-none"
                        >
                            {toTagSlug(tag) || tag}
                            <span
                                aria-hidden="true"
                                className="text-accent-dim"
                            >
                                /
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    )
}
