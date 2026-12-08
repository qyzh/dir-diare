'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    GridViewIcon,
    File01Icon,
    Note01Icon,
    MusicNote01Icon,
    Image01Icon,
    ImageUploadIcon,
    Tag01Icon,
    ArrowUpRight01Icon,
    Logout01Icon,
    Add01Icon,
} from '@hugeicons/core-free-icons'
import { signOut } from 'next-auth/react'
import { artPostAdmin } from '../content/kinds/artPosts'
import { noteAdmin } from '../content/kinds/notes'
import { postAdmin } from '../content/kinds/posts'
import { songAdmin } from '../content/kinds/songs'
import { tagAdmin } from '../content/kinds/tags'
import { kindTitle } from '../content/contentEditor'
import { useNavCounts, type NavCounts } from './useNavCounts'

interface NavItem {
    href: string
    label: string
    exact?: boolean
    icon: IconSvgObject
    /** What the rail shows beside the label. */
    hint?: (counts: NavCounts) => string | null
}

const WRITE_ITEMS: NavItem[] = [
    { href: '/x', label: 'Overview', exact: true, icon: GridViewIcon },
    {
        href: postAdmin.paths.list,
        label: postAdmin.label,
        icon: File01Icon,
        hint: (c) =>
            c.draftPosts
                ? `${c.draftPosts} draft${c.draftPosts > 1 ? 's' : ''}`
                : (c.posts?.toString() ?? null),
    },
    {
        href: noteAdmin.paths.list,
        label: noteAdmin.label,
        icon: Note01Icon,
        hint: (c) => c.notes?.toString() ?? null,
    },
    {
        href: songAdmin.paths.list,
        label: songAdmin.label,
        icon: MusicNote01Icon,
        hint: (c) => c.songs?.toString() ?? null,
    },
    {
        href: artPostAdmin.paths.list,
        label: artPostAdmin.label,
        icon: Image01Icon,
        hint: (c) => c.art?.toString() ?? null,
    },
]

const LIBRARY_ITEMS: NavItem[] = [
    { href: '/x/images', label: 'Images', icon: ImageUploadIcon },
    {
        href: tagAdmin.paths.list,
        label: tagAdmin.label,
        icon: Tag01Icon,
        hint: (c) => c.tags?.toString() ?? null,
    },
]

const MOBILE_ITEMS = [...WRITE_ITEMS, ...LIBRARY_ITEMS]

const CREATE_ITEMS = [
    postAdmin,
    noteAdmin,
    songAdmin,
    artPostAdmin,
    tagAdmin,
].map((kind) => ({ href: kind.paths.create, label: kindTitle(kind) }))

function useActive() {
    const pathname = usePathname()
    return (item: NavItem) =>
        item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function NewMenu({ compact }: { compact: boolean }) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const onDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={compact ? 'New' : undefined}
                title={compact ? 'New' : undefined}
                onClick={() => setOpen((v) => !v)}
                className="flex h-9 pointer-coarse:h-11 w-full cursor-pointer items-center justify-center gap-1.5 border border-accent-strong bg-accent font-mono text-[13px] text-bg transition-colors duration-150 hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg-header"
            >
                <HugeiconsIcon icon={Add01Icon} size={14} />
                {!compact && 'New'}
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute left-0 top-full z-50 mt-1 w-44 border border-line bg-bg-header py-1 shadow-xl shadow-black/50"
                >
                    {CREATE_ITEMS.map((item) => (
                        <Link
                            key={item.href}
                            role="menuitem"
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className="block px-3 py-2 font-mono text-[13px] text-text-mid transition-colors duration-150 hover:bg-bg-card hover:text-accent"
                        >
                            {item.label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}

function RailLink({
    item,
    active,
    compact,
    counts,
}: {
    item: NavItem
    active: boolean
    compact: boolean
    counts: NavCounts
}) {
    const hint = item.hint?.(counts)
    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            aria-label={compact ? item.label : undefined}
            title={compact ? item.label : undefined}
            className={[
                'flex min-h-9 pointer-coarse:min-h-11 items-center border-l-2 px-2 font-mono text-[13px] transition-colors duration-150',
                compact ? 'justify-center' : 'justify-between',
                active
                    ? 'border-l-accent bg-bg-card text-accent'
                    : 'border-l-transparent text-text-dim hover:bg-bg-card/60 hover:text-text-mid',
            ].join(' ')}
        >
            <span className="flex items-center gap-2.5">
                <HugeiconsIcon
                    icon={item.icon}
                    size={15}
                    className={active ? '' : 'opacity-70'}
                />
                {!compact && item.label}
            </span>
            {!compact && hint && (
                <span
                    className={`text-[11px] tabular-nums ${active ? 'text-accent-dim' : 'text-text-muted'}`}
                >
                    {hint}
                </span>
            )}
        </Link>
    )
}

export default function AdminSidebar({
    compact = false,
}: {
    /** Icons only, so the editor keeps its width. */
    compact?: boolean
}) {
    const isActive = useActive()
    const counts = useNavCounts()

    return (
        <>
            {/* Mobile: bottom nav, 44px+ hit areas */}
            <nav
                aria-label="Admin primary"
                className="fixed inset-x-0 bottom-0 z-50 flex h-[var(--admin-tabbar-h)] border-t border-line bg-bg-header pb-[env(safe-area-inset-bottom,0px)] md:hidden"
            >
                {MOBILE_ITEMS.map((item) => {
                    const active = isActive(item)
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            className={[
                                'flex flex-1 flex-col items-center justify-center gap-1 border-t-2 py-2 font-mono text-xs transition-colors duration-150',
                                active
                                    ? 'border-t-accent bg-bg-card text-accent'
                                    : 'border-t-transparent text-text-dim hover:text-text-mid',
                            ].join(' ')}
                        >
                            <HugeiconsIcon
                                icon={item.icon}
                                size={15}
                                className={active ? '' : 'opacity-60'}
                            />
                            {item.label}
                        </Link>
                    )
                })}
            </nav>

            {/* Desktop: left rail */}
            <aside
                className={[
                    'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line/60 bg-bg-header py-5 md:flex',
                    compact ? 'w-14 px-2' : 'w-52 px-3',
                ].join(' ')}
            >
                <Link
                    href="/x"
                    aria-label="Admin overview"
                    className={`font-serif text-base text-text-bright ${compact ? 'text-center' : 'px-2'}`}
                >
                    {compact ? (
                        <>
                            d<span className="text-accent">—</span>d
                        </>
                    ) : (
                        <>
                            dir<span className="text-accent">—</span>diare{' '}
                            <span className="font-body text-[13px] text-text-muted">
                                /x
                            </span>
                        </>
                    )}
                </Link>

                <div className="mt-5">
                    <NewMenu compact={compact} />
                </div>

                <nav aria-label="Admin primary" className="mt-3">
                    {!compact && (
                        <p className="mx-2 mb-1.5 mt-3 font-mono text-xs text-text-muted">
                            Write
                        </p>
                    )}
                    <div className="space-y-px">
                        {WRITE_ITEMS.map((item) => (
                            <RailLink
                                key={item.href}
                                item={item}
                                active={isActive(item)}
                                compact={compact}
                                counts={counts}
                            />
                        ))}
                    </div>
                    {!compact && (
                        <p className="mx-2 mb-1.5 mt-6 font-mono text-xs text-text-muted">
                            Library
                        </p>
                    )}
                    <div className={`space-y-px ${compact ? 'mt-4' : ''}`}>
                        {LIBRARY_ITEMS.map((item) => (
                            <RailLink
                                key={item.href}
                                item={item}
                                active={isActive(item)}
                                compact={compact}
                                counts={counts}
                            />
                        ))}
                    </div>
                </nav>

                <div className="mt-auto space-y-px">
                    <Link
                        href="/"
                        target="_blank"
                        aria-label={compact ? 'View site' : undefined}
                        title={compact ? 'View site' : undefined}
                        className={`flex min-h-9 pointer-coarse:min-h-11 items-center gap-2.5 border-l-2 border-l-transparent px-2 font-mono text-xs text-text-dim transition-colors duration-150 hover:text-text-mid ${compact ? 'justify-center' : ''}`}
                    >
                        <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} />
                        {!compact && 'View site'}
                    </Link>
                    <button
                        type="button"
                        onClick={() => signOut()}
                        aria-label={compact ? 'Sign out' : undefined}
                        title={compact ? 'Sign out' : undefined}
                        className={`flex min-h-9 pointer-coarse:min-h-11 w-full cursor-pointer items-center gap-2.5 border-l-2 border-l-transparent px-2 font-mono text-xs text-text-dim transition-colors duration-150 hover:text-danger ${compact ? 'justify-center' : ''}`}
                    >
                        <HugeiconsIcon icon={Logout01Icon} size={14} />
                        {!compact && 'Sign out'}
                    </button>
                </div>
            </aside>
        </>
    )
}
