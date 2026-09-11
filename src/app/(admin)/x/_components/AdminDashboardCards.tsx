'use client'

import Link from 'next/link'

interface AdminDashboardCardsProps {
    postsCount: number
    notesCount: number
    artCount: number
}

const CARD_META = [
    {
        key: 'posts' as const,
        label: 'Posts',
        accentColor: '#c4aa7e',
        manageHref: '/x/posts',
        createHref: '/x/posts/create',
    },
    {
        key: 'notes' as const,
        label: 'Notes',
        accentColor: '#8a9e7e',
        manageHref: '/x/noteqs',
        createHref: '/x/noteqs/create',
    },
    {
        key: 'art' as const,
        label: 'Art',
        accentColor: '#9e7e8a',
        manageHref: '/x/artposts',
        createHref: '/x/artposts/create',
    },
]

export default function AdminDashboardCards({
    postsCount,
    notesCount,
    artCount,
}: AdminDashboardCardsProps) {
    const counts: Record<string, number> = {
        posts: postsCount,
        notes: notesCount,
        art: artCount,
    }
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {CARD_META.map((card) => (
                <div
                    key={card.key}
                    className="flex flex-col rounded-[2px] border border-line bg-bg-card px-[22px] pt-6"
                    style={{ borderTop: `2px solid ${card.accentColor}` }}
                >
                    <p className="mb-3 font-mono text-[8px] tracking-[0.22em] uppercase text-text-dim">
                        {card.label}
                    </p>
                    <p
                        className="mb-6 font-serif text-[52px] leading-none tracking-tight"
                        style={{ color: card.accentColor }}
                    >
                        {counts[card.key]}
                    </p>
                    <div className="mt-auto flex border-t border-line">
                        <Link
                            href={card.manageHref}
                            className="flex-1 py-3 font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted no-underline transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:text-text-mid"
                        >
                            Manage
                        </Link>
                        <Link
                            href={card.createHref}
                            className="py-3 pl-4 font-mono text-[10px] tracking-[0.12em] uppercase transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:opacity-70"
                            style={{ color: card.accentColor }}
                        >
                            + New
                        </Link>
                    </div>
                </div>
            ))}
        </div>
    )
}
