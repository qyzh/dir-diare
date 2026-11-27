'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

const menulinks = [
    { label: 'Journal', href: '/w' },
    { label: 'Quotes', href: '/n' },
    { label: 'Songs', href: '/m' },
    { label: 'Projects', href: '/l' },
    { label: 'Gallery', href: '/g' },
    { label: 'About', href: '/about' },
]

const logoImages = [
    '/images/dirhat.png',
    '/images/dirhelm.png',
    '/images/dirskull.png',
    '/images/dircave.png',
    '/images/dirwater.png',
    '/images/dirball.png',
    '/images/dirrose.png',
]

function isActive(pathname: string, href: string) {
    if (href === '/about') return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
}

function currentLabel(pathname: string) {
    const match = menulinks.find((link) => isActive(pathname, link.href))
    return match ? match.label : 'dir-diare'
}

export default function SiteShell() {
    const pathname = usePathname() ?? ''
    const [open, setOpen] = useState(false)
    const [logoSrc, setLogoSrc] = useState<string | null>(null)
    const islandRef = useRef<HTMLDivElement>(null)

    // Pick random logo on mount (changes per refresh only)
    useEffect(() => {
        setLogoSrc(logoImages[Math.floor(Math.random() * logoImages.length)])
    }, [])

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
            className="fixed top-3 inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
        >
            <TStagger delay={0} className="pointer-events-auto max-w-full">
                <TStaggerLine index={1}>
                    <div
                        ref={islandRef}
                        className={[
                            'group/island relative flex flex-col md:flex-row md:items-center',
                            'rounded-2xl md:rounded-full border border-line-strong/80',
                            'bg-bg-header/95 backdrop-blur-md',
                            'shadow-[0_10px_28px_-8px_rgb(0_0_0/0.55)]',
                            'px-3 py-1.5 transition-all duration-300 ease-out',
                            'max-w-[calc(100vw-2rem)]',
                        ].join(' ')}
                    >
                        <div className="flex items-center justify-between gap-2.5">
                            <Link
                                href="/"
                                className="inline-flex items-center shrink-0 text-text-bright hover:scale-110 duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 rounded-full"
                                aria-label="dir-diare — home"
                                onClick={() => setOpen(false)}
                            >
                                {logoSrc ? (
                                    <Image
                                        src={logoSrc}
                                        alt=""
                                        width={24}
                                        height={28}
                                        className="h-6 w-6 shrink-0 object-contain [image-rendering:pixelated]"
                                        aria-hidden
                                        priority
                                    />
                                ) : (
                                    <span
                                        className="h-6 w-6 shrink-0"
                                        aria-hidden
                                    />
                                )}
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
                                    'inline-flex items-center gap-1.5 px-1.5 py-0.5',
                                    'font-body text-[13px] leading-none tracking-wide text-text-mid',
                                    'hover:text-text-bright transition-colors duration-150',
                                    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 rounded-sm',
                                    'md:group-hover/island:hidden md:group-focus-within/island:hidden',
                                    open ? 'md:hidden' : '',
                                ].join(' ')}
                            >
                                <span className="text-accent">
                                    {activeName}
                                </span>
                                <span
                                    aria-hidden
                                    className={[
                                        'text-[10px] text-text-muted transition-transform duration-200',
                                        open ? 'rotate-180' : '',
                                    ].join(' ')}
                                >
                                    ▾
                                </span>
                            </button>

                            {/* Desktop inline links (expand on hover, focus-within, or click) */}
                            <nav
                                aria-label="Primary"
                                className={[
                                    'hidden md:flex items-center overflow-hidden transition-all duration-300 ease-out',
                                    open
                                        ? 'md:max-w-[520px] md:opacity-100'
                                        : 'md:max-w-0 md:opacity-0 md:group-hover/island:max-w-[520px] md:group-hover/island:opacity-100 md:group-focus-within/island:max-w-[520px] md:group-focus-within/island:opacity-100',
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
                                                        'inline-flex items-center whitespace-nowrap',
                                                        'px-2 py-1 rounded-full text-[13px] leading-none tracking-wide font-body',
                                                        'transition-colors duration-150',
                                                        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50',
                                                        active
                                                            ? 'text-accent bg-bg-card'
                                                            : 'text-text-mid hover:text-text-bright hover:bg-bg-card/60',
                                                    ].join(' ')}
                                                >
                                                    {link.label}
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
                                    ? 'max-h-60 opacity-100 pt-2 mt-2 border-t border-line/60'
                                    : 'max-h-0 opacity-0 pointer-events-none',
                            ].join(' ')}
                        >
                            <ul className="flex flex-wrap items-center justify-center gap-1.5 pb-0.5">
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
                                                    'inline-flex items-center px-2.5 py-1.5 rounded-full',
                                                    'text-[13px] leading-none tracking-wide font-body',
                                                    'transition-colors duration-150',
                                                    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50',
                                                    active
                                                        ? 'text-accent bg-bg-card border border-accent/30'
                                                        : 'text-text-mid hover:text-text-bright hover:bg-bg-card',
                                                ].join(' ')}
                                            >
                                                {link.label}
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
