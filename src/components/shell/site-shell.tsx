'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

const menulinks = [
    { label: 'Journal', href: '/w' },
    { label: 'Quotes', href: '/n' },
    { label: 'Songs', href: '/m' },
    { label: 'Projects', href: '/l' },
    { label: 'Gallery', href: '/g' },
    { label: 'About', href: '/about' },
]

/**
 * The island's glass: the header tone at this opacity over a blur. Raise the
 * number for a more solid pill, lower it for more see-through.
 */
const ISLAND_GLASS = 'bg-bg-header/78 backdrop-blur-md'

/**
 * Optical centring for a Courier Prime label at line-height 1. The font's
 * ascent (1600) outweighs its descent (700), so its capitals centre 0.07em
 * above the line box: nudge the label down by that much. The negative margin
 * takes back the trailing `tracking-wide` letter-spacing after the last
 * glyph, which would otherwise push the label left of centre.
 */
const LABEL_CENTRE = 'translate-y-[0.07em] -mr-[0.025em]'

function isActive(pathname: string, href: string) {
    if (href === '/about') return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
}

function currentLabel(pathname: string) {
    const match = menulinks.find((link) => isActive(pathname, link.href))
    // The wordmark beside the logo already names the site on the home page.
    return match ? match.label : 'Menu'
}

export default function SiteShell() {
    const pathname = usePathname() ?? ''
    const [open, setOpen] = useState(false)
    const islandRef = useRef<HTMLDivElement>(null)

    // Close menu on route change
    useEffect(() => {
        setOpen(false)
    }, [pathname])

    // Close on Escape or outside click
    useEffect(() => {
        if (!open) return
        function onKey(e: KeyboardEvent) {
            if (e.key === 'Escape') setOpen(false)
        }
        function onPointerDown(e: PointerEvent) {
            if (
                islandRef.current &&
                !islandRef.current.contains(e.target as Node)
            ) {
                setOpen(false)
            }
        }
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onPointerDown)
        return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onPointerDown)
        }
    }, [open])

    // Close when resizing to desktop
    useEffect(() => {
        const mql = window.matchMedia('(min-width: 768px)')
        function onChange(e: MediaQueryListEvent) {
            if (e.matches) setOpen(false)
        }
        mql.addEventListener('change', onChange)
        return () => mql.removeEventListener('change', onChange)
    }, [])

    const activeName = currentLabel(pathname)

    return (
        <header
            id="flex-header"
            className="fixed top-(--nav-top) inset-x-0 z-40 flex justify-center px-(--page-gutter) pointer-events-none"
        >
            <TStagger delay={0} className="pointer-events-auto max-w-full">
                <TStaggerLine index={1}>
                    <div
                        ref={islandRef}
                        className={[
                            'group/island relative flex flex-col md:flex-row md:items-center',
                            'rounded-2xl md:rounded-full border border-line-strong/80',
                            ISLAND_GLASS,
                            'shadow-[0_10px_28px_-8px_rgb(0_0_0/0.55)]',
                            'px-3 transition-all duration-300 ease-out',
                            'max-w-full',
                        ].join(' ')}
                    >
                        <div className="flex items-center justify-between gap-2.5">
                            <Link
                                href="/"
                                className="inline-flex min-h-(--hit) min-w-(--hit) shrink-0 items-center justify-center gap-2 rounded-full pr-1.5 text-text-bright duration-200 hover:scale-110 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
                                aria-label="dir-diare, home"
                                onClick={() => setOpen(false)}
                            >
                                <span
                                    aria-hidden
                                    className="font-serif text-xl leading-none"
                                >
                                    d<span className="text-accent">—</span>d
                                </span>
                                <span
                                    aria-hidden
                                    className="font-serif text-base leading-none tracking-wide"
                                >
                                    dir-diare
                                </span>
                            </Link>

                            {/* Compact label at rest; toggles menu on mobile, reveals inline links on desktop hover/focus */}
                            <button
                                type="button"
                                aria-label={
                                    open
                                        ? 'Close navigation'
                                        : 'Open navigation'
                                }
                                aria-expanded={open}
                                aria-controls="island-nav"
                                onClick={() => setOpen((v) => !v)}
                                className={[
                                    'inline-flex min-h-(--hit) items-center gap-2.5 px-1.5',
                                    'font-body text-[13px] leading-none tracking-wide text-text-mid',
                                    'hover:text-text-bright transition-colors duration-150',
                                    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 rounded-sm',
                                    'md:group-hover/island:hidden md:group-focus-within/island:hidden',
                                    open ? 'md:hidden' : '',
                                ].join(' ')}
                            >
                                <span className={`text-accent ${LABEL_CENTRE}`}>
                                    {activeName}
                                </span>
                                {/* Same 24px box and gap as the logo on the
                                    other side, so the label sits on the
                                    pill's centre line. */}
                                <span
                                    aria-hidden
                                    className={[
                                        'inline-flex h-6 w-6 shrink-0 items-center justify-center text-text-muted transition-transform duration-200',
                                        open ? 'rotate-180' : '',
                                    ].join(' ')}
                                >
                                    <HugeiconsIcon
                                        icon={ArrowDown01Icon}
                                        size={12}
                                        strokeWidth={2}
                                        className="size-(--icon-sm)"
                                    />
                                </span>
                            </button>

                            {/* Desktop inline links (expand on hover, focus-within, or click) */}
                            <nav
                                aria-label="Primary"
                                className={[
                                    'hidden md:flex items-center overflow-hidden transition-all duration-300 ease-out',
                                    // Collapsed, the nav is 0px wide but still a flex
                                    // item, so the row's gap would leave 10px of
                                    // empty pill after the label: -ml-2.5 takes it back.
                                    open
                                        ? 'md:ml-0 md:max-w-[520px] md:opacity-100'
                                        : 'md:-ml-2.5 md:max-w-0 md:opacity-0 md:group-hover/island:ml-0 md:group-hover/island:max-w-[520px] md:group-hover/island:opacity-100 md:group-focus-within/island:ml-0 md:group-focus-within/island:max-w-[520px] md:group-focus-within/island:opacity-100',
                                ].join(' ')}
                            >
                                <ul className="flex items-center gap-1 px-1">
                                    {menulinks.map((link) => {
                                        const active = isActive(
                                            pathname,
                                            link.href
                                        )
                                        return (
                                            <li
                                                key={link.href}
                                                className="list-none"
                                            >
                                                <Link
                                                    href={link.href}
                                                    aria-current={
                                                        active
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    onClick={() =>
                                                        setOpen(false)
                                                    }
                                                    className={[
                                                        'group/link inline-flex min-h-(--hit) items-center whitespace-nowrap',
                                                        'text-[13px] leading-none tracking-wide font-body',
                                                        'transition-colors duration-150',
                                                        'focus-visible:outline-none',
                                                        active
                                                            ? 'text-accent'
                                                            : 'text-text-mid hover:text-text-bright',
                                                    ].join(' ')}
                                                >
                                                    <span
                                                        className={[
                                                            'rounded-full px-2.5 py-2 transition-colors duration-150',
                                                            'group-focus-visible/link:ring-1 group-focus-visible/link:ring-accent/50',
                                                            active
                                                                ? 'bg-bg-card'
                                                                : 'group-hover/link:bg-bg-card/60',
                                                        ].join(' ')}
                                                    >
                                                        <span
                                                            className={
                                                                LABEL_CENTRE
                                                            }
                                                        >
                                                            {link.label}
                                                        </span>
                                                    </span>
                                                </Link>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </nav>
                        </div>

                        {/* Mobile expanded links */}
                        <nav
                            id="island-nav"
                            aria-label="Mobile primary"
                            aria-hidden={!open}
                            className={[
                                'md:hidden overflow-hidden transition-all duration-200 ease-out',
                                open
                                    ? 'max-h-60 opacity-100 mt-0 border-t border-line/60'
                                    : 'max-h-0 opacity-0 pointer-events-none',
                            ].join(' ')}
                        >
                            <ul className="flex flex-wrap items-center justify-center gap-x-1.5">
                                {menulinks.map((link) => {
                                    const active = isActive(pathname, link.href)
                                    return (
                                        <li
                                            key={link.href}
                                            className="list-none"
                                        >
                                            <Link
                                                href={link.href}
                                                aria-current={
                                                    active ? 'page' : undefined
                                                }
                                                onClick={() => setOpen(false)}
                                                className={[
                                                    'group/link inline-flex min-h-(--hit) items-center',
                                                    'text-[13px] leading-none tracking-wide font-body',
                                                    'transition-colors duration-150',
                                                    'focus-visible:outline-none',
                                                    active
                                                        ? 'text-accent'
                                                        : 'text-text-mid hover:text-text-bright',
                                                ].join(' ')}
                                            >
                                                <span
                                                    className={[
                                                        'rounded-full border px-3 py-2.5 transition-colors duration-150',
                                                        'group-focus-visible/link:ring-1 group-focus-visible/link:ring-accent/50',
                                                        active
                                                            ? 'border-accent/30 bg-bg-card'
                                                            : 'border-transparent group-hover/link:bg-bg-card',
                                                    ].join(' ')}
                                                >
                                                    <span
                                                        className={LABEL_CENTRE}
                                                    >
                                                        {link.label}
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    )
                                })}
                            </ul>
                        </nav>
                    </div>
                </TStaggerLine>
            </TStagger>
        </header>
    )
}
