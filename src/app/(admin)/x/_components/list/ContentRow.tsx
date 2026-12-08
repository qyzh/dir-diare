import type { ReactNode } from 'react'
import Link from 'next/link'

interface ContentRowProps {
    /** Where the row opens for editing. */
    href: string
    title: string
    /** Draft/published dot. Leave out for content with no status. */
    status?: 'draft' | 'published'
    /** A cover or thumbnail shown before the title. */
    leading?: ReactNode
    /** Second line: tags, singer, source. */
    meta?: ReactNode
    date?: string
    /** Row actions (see RowQuickActions). */
    actions?: ReactNode
    /** Dim the row while one of its actions runs. */
    busy?: boolean
}

/**
 * One line of an admin list. The whole row opens the item; the action
 * buttons sit above that link. The title uses the public list's dither
 * hover so the admin and the site read as one place.
 */
export default function ContentRow({
    href,
    title,
    status,
    leading,
    meta,
    date,
    actions,
    busy = false,
}: ContentRowProps) {
    return (
        <article
            className={`group journal-row flex flex-wrap items-center gap-x-3.5 gap-y-2 sm:flex-nowrap border-b !border-b-line/60 px-3 py-3 hover:bg-bg-card focus-within:bg-bg-card sm:gap-x-4 ${busy ? 'opacity-50' : ''}`}
        >
            <span className="journal-row-dither" aria-hidden />
            {status && (
                <span
                    role="img"
                    aria-label={status}
                    title={status === 'published' ? 'Published' : 'Draft'}
                    className={`h-2 w-2 shrink-0 rounded-full ${status === 'published' ? 'bg-success' : 'border border-text-muted'}`}
                />
            )}
            {leading}
            <div className="min-w-0 flex-1">
                <Link
                    href={href}
                    className="line-clamp-1 font-serif text-xl leading-tight text-text-main transition-colors duration-150 after:absolute after:inset-0 after:content-[''] hover:text-text-bright focus-visible:outline-none focus-visible:after:ring-1 focus-visible:after:ring-accent"
                >
                    {title}
                </Link>
                {meta ? (
                    <p className="mt-1 line-clamp-1 text-[13px] text-text-muted">
                        {meta}
                    </p>
                ) : null}
            </div>
            {date ? (
                <time className="hidden w-28 shrink-0 text-right text-[13px] tabular-nums text-text-muted transition-opacity duration-150 sm:block lg:group-focus-within:opacity-0 lg:group-hover:opacity-0">
                    {date}
                </time>
            ) : null}
            {/* On wide screens the actions take the date's place on hover. */}
            {actions ? (
                <div className="basis-full sm:shrink-0 sm:basis-auto lg:absolute lg:right-3 lg:top-1/2 lg:-translate-y-1/2">
                    {actions}
                </div>
            ) : null}
        </article>
    )
}
