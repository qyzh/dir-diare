'use client'

import Link from 'next/link'
import { useRef } from 'react'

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

function TiltCard({
    children,
    accentColor,
}: {
    children: React.ReactNode
    accentColor: string
}) {
    const wrapRef = useRef<HTMLDivElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const MAX = 10

    const handleMove = (e: React.PointerEvent) => {
        const wrap = wrapRef.current
        const card = cardRef.current
        if (!wrap || !card) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return
        const r = wrap.getBoundingClientRect()
        const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
        const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
        wrap.classList.add('is-hover')
        card.classList.add('is-tilting')
        card.style.setProperty(
            '--tilt-ry',
            `${((px - 0.5) * MAX).toFixed(2)}deg`
        )
        card.style.setProperty(
            '--tilt-rx',
            `${((0.5 - py) * MAX).toFixed(2)}deg`
        )
        card.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`)
        card.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`)
    }
    const handleLeave = (e: React.PointerEvent) => {
        const wrap = wrapRef.current
        const card = cardRef.current
        if (!wrap || !card) return
        if (e.pointerType === 'mouse') {
            wrap.classList.remove('is-hover')
            card.classList.remove('is-tilting')
            card.style.setProperty('--tilt-rx', '0deg')
            card.style.setProperty('--tilt-ry', '0deg')
        }
    }
    const handleUp = () => {
        const wrap = wrapRef.current
        const card = cardRef.current
        if (!wrap || !card) return
        wrap.classList.remove('is-hover')
        card.classList.remove('is-tilting')
        card.style.setProperty('--tilt-rx', '0deg')
        card.style.setProperty('--tilt-ry', '0deg')
    }

    return (
        <div
            ref={wrapRef}
            className="t-tilt"
            onPointerMove={handleMove}
            onPointerLeave={handleLeave}
            onPointerUp={handleUp}
            onPointerCancel={handleUp}
        >
            <div
                ref={cardRef}
                className="t-tilt-card flex flex-col bg-bg px-[22px] pt-6"
                style={{ borderTop: `2px solid ${accentColor}` }}
            >
                {children}
                <div className="t-tilt-glare" aria-hidden="true" />
            </div>
        </div>
    )
}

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
                <TiltCard key={card.key} accentColor={card.accentColor}>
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
                </TiltCard>
            ))}
        </div>
    )
}
