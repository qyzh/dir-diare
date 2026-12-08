'use client'

import Link from 'next/link'

interface AdminDashboardCardsProps {
    postsCount: number
    draftCount: number
    notesCount: number
    artCount: number
}

/**
 * The three content counts as one ruled strip, each opening its list, with
 * a New link beside it. Gold marks the thing that needs attention (drafts).
 */
export default function AdminDashboardCards({
    postsCount,
    draftCount,
    notesCount,
    artCount,
}: AdminDashboardCardsProps) {
    const items = [
        {
            key: 'posts',
            label: draftCount
                ? `Posts, ${draftCount} draft${draftCount > 1 ? 's' : ''}`
                : 'Posts',
            count: postsCount,
            manageHref: '/x/posts',
            createHref: '/x/posts/create',
            attention: draftCount > 0,
        },
        {
            key: 'notes',
            label: 'Notes',
            count: notesCount,
            manageHref: '/x/noteqs',
            createHref: '/x/noteqs/create',
            attention: false,
        },
        {
            key: 'art',
            label: 'Projects',
            count: artCount,
            manageHref: '/x/artposts',
            createHref: '/x/artposts/create',
            attention: false,
        },
    ]

    return (
        <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">
            {items.map((item) => (
                <div key={item.key} className="flex flex-col bg-bg px-5 py-5">
                    <Link
                        href={item.manageHref}
                        className="group inline-flex flex-col focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    >
                        <span
                            className={`font-serif text-5xl leading-none tabular-nums transition-colors duration-150 group-hover:text-accent-bright ${item.attention ? 'text-accent' : 'text-text-bright'}`}
                        >
                            {item.count}
                        </span>
                        <span className="mt-2 text-sm text-text-dim transition-colors duration-150 group-hover:text-text-mid">
                            {item.label}
                        </span>
                    </Link>
                    <Link
                        href={item.createHref}
                        className="mt-4 inline-flex min-h-8 pointer-coarse:min-h-11 items-center self-start text-sm text-accent transition-colors duration-150 hover:text-accent-bright"
                    >
                        New{' '}
                        {item.key === 'art' ? 'project' : item.key.slice(0, -1)}
                    </Link>
                </div>
            ))}
        </div>
    )
}
