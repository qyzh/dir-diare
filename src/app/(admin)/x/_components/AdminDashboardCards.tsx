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
        dimColor: '#3a2e1e',
        manageHref: '/x/posts',
        createHref: '/x/posts/create',
    },
    {
        key: 'notes' as const,
        label: 'Notes',
        accentColor: '#8a9e7e',
        dimColor: '#1e2e1a',
        manageHref: '/x/noteqs',
        createHref: '/x/noteqs/create',
    },
    {
        key: 'art' as const,
        label: 'Art',
        accentColor: '#9e7e8a',
        dimColor: '#2e1e26',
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
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-px bg-line">
            {CARD_META.map((card) => (
                <div
                    key={card.key}
                    className="flex flex-col bg-bg px-[22px] pt-6"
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
                            className="flex-1 py-3 text-[10px] tracking-[0.12em] uppercase font-mono text-text-muted no-underline hover:text-text-mid transition-colors duration-150"
                        >
                            Manage
                        </Link>
                        <Link
                            href={card.createHref}
                            className="py-3 pl-4 text-[10px] tracking-[0.12em] uppercase font-mono transition-opacity duration-150 hover:opacity-70"
                            style={{
                                color: card.accentColor,
                            }}
                        >
                            + New
                        </Link>
                    </div>
                </div>
            ))}
        </div>
    )
}
