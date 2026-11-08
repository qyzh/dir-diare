'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import ThemePicker from './theme-picker'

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

export default function SiteShell() {
    const pathname = usePathname()
    const [open, setOpen] = useState(false)
    const [logoSrc, setLogoSrc] = useState<string | null>(null)

    // Pick random logo on mount (changes per refresh only)
    useEffect(() => {
        setLogoSrc(logoImages[Math.floor(Math.random() * logoImages.length)])
    }, [])

    // Close menu on route change
    useEffect(() => {
        setOpen(false)
    }, [pathname])

    // Close on Escape and lock body scroll when open
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === 'Escape') setOpen(false)
        }
        if (open) {
            document.addEventListener('keydown', onKey)
            document.body.style.overflow = 'hidden'
        }
        return () => {
            document.removeEventListener('keydown', onKey)
            document.body.style.overflow = ''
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

    return (
        <header
            id="flex-header"
            className="sticky top-0 z-40 w-full border-b border-line/60 bg-bg-header"
        >
            <div className="max-w-5xl mx-auto px-4 sm:px-8 py-2.5 sm:py-3">
                <TStagger delay={0} className="block w-full">
                    <TStaggerLine index={1}>
                        <div className="flex w-full items-center justify-between gap-4">
                            <div className="flex items-center">
                                <Link
                                    href="/"
                                    className="group inline-flex items-baseline gap-2 shrink-0 text-text-bright hover:scale-120 duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-header rounded-[1px]"
                                    aria-label="dir-diare — home"
                                    onClick={() => setOpen(false)}
                                >
                                    {logoSrc ? (
                                        <Image
                                            src={logoSrc}
                                            alt=""
                                            width={28}
                                            height={33}
                                            className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]"
                                            aria-hidden
                                            priority
                                        />
                                    ) : (
                                        <span
                                            className="h-8 w-8 shrink-0"
                                            aria-hidden
                                        />
                                    )}
                                </Link>
                            </div>
                            <div className="flex items-center gap-2">
                                {/* Desktop nav */}
                                <nav
                                    aria-label="Primary"
                                    className="hidden md:flex items-center"
                                >
                                    <ul className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-1.5">
                                        {menulinks.map((link) => {
                                            const active = isActive(
                                                pathname ?? '',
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
                                                        className={[
                                                            'inline-flex items-center justify-center',
                                                            'min-h-[28px] px-2 sm:px-2.5',
                                                            'rounded-[2px] border text-[12px] sm:text-[13px] leading-none tracking-wide',
                                                            'font-body transition-colors duration-200',
                                                            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-header',
                                                            active
                                                                ? 'bg-bg-card border-accent/30 text-accent'
                                                                : 'bg-transparent border-transparent text-text-mid hover:text-text-bright hover:bg-bg-card hover:border-line active:bg-bg-hover',
                                                        ].join(' ')}
                                                    >
                                                        <span
                                                            aria-hidden
                                                            className={
                                                                active
                                                                    ? 'text-accent/60 pr-[1px]'
                                                                    : 'text-text-muted/60 pr-[1px]'
                                                            }
                                                        >
                                                            [
                                                        </span>
                                                        <span>
                                                            {link.label}
                                                        </span>
                                                        <span
                                                            aria-hidden
                                                            className={
                                                                active
                                                                    ? 'text-accent/60 pl-[1px]'
                                                                    : 'text-text-muted/60 pl-[1px]'
                                                            }
                                                        >
                                                            ]
                                                        </span>
                                                    </Link>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </nav>

                                <ThemePicker />

                                {/* Hamburger — mobile only */}
                                <button
                                    type="button"
                                    aria-label={
                                        open ? 'Close menu' : 'Open menu'
                                    }
                                    aria-expanded={open}
                                    aria-controls="mobile-menu"
                                    onClick={() => setOpen((v) => !v)}
                                    className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line/60 bg-transparent text-text-mid hover:text-text-bright hover:bg-bg-card hover:border-line active:bg-bg-hover transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-header"
                                >
                                    <span className="relative block h-3.5 w-4">
                                        <span
                                            className={[
                                                'absolute left-0 top-0 block h-0.5 w-full bg-current transition-all duration-200',
                                                open
                                                    ? 'translate-y-[6px] rotate-45'
                                                    : '',
                                            ].join(' ')}
                                        />
                                        <span
                                            className={[
                                                'absolute left-0 top-[6px] block h-0.5 w-full bg-current transition-opacity duration-150',
                                                open
                                                    ? 'opacity-0'
                                                    : 'opacity-100',
                                            ].join(' ')}
                                        />
                                        <span
                                            className={[
                                                'absolute left-0 top-[12px] block h-0.5 w-full bg-current transition-all duration-200',
                                                open
                                                    ? '-translate-y-[6px] -rotate-45'
                                                    : '',
                                            ].join(' ')}
                                        />
                                    </span>
                                </button>
                            </div>
                        </div>
                    </TStaggerLine>
                </TStagger>
            </div>

            {/* Mobile menu panel */}
            <div
                id="mobile-menu"
                aria-hidden={!open}
                className={[
                    'md:hidden overflow-hidden border-t border-line/60 bg-bg-header transition-all duration-200 ease-out',
                    open
                        ? 'max-h-[420px] opacity-100'
                        : 'max-h-0 opacity-0 pointer-events-none border-t-transparent',
                ].join(' ')}
            >
                <nav aria-label="Mobile primary" className="px-4 py-3 sm:px-8">
                    <ul className="flex flex-col gap-1">
                        {menulinks.map((link) => {
                            const active = isActive(pathname ?? '', link.href)
                            return (
                                <li key={link.href} className="list-none">
                                    <Link
                                        href={link.href}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        onClick={() => setOpen(false)}
                                        className={[
                                            'flex items-center justify-between',
                                            'min-h-[40px] px-3',
                                            'rounded-[2px] border text-[14px] leading-none tracking-wide',
                                            'font-body transition-colors duration-200',
                                            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-header',
                                            active
                                                ? 'bg-bg-card border-accent/30 text-accent'
                                                : 'bg-transparent border-transparent text-text-mid hover:text-text-bright hover:bg-bg-card hover:border-line active:bg-bg-hover',
                                        ].join(' ')}
                                    >
                                        <span className="inline-flex items-center">
                                            <span
                                                aria-hidden
                                                className={
                                                    active
                                                        ? 'text-accent/60 pr-[1px]'
                                                        : 'text-text-muted/60 pr-[1px]'
                                                }
                                            >
                                                [
                                            </span>
                                            <span>{link.label}</span>
                                            <span
                                                aria-hidden
                                                className={
                                                    active
                                                        ? 'text-accent/60 pl-[1px]'
                                                        : 'text-text-muted/60 pl-[1px]'
                                                }
                                            >
                                                ]
                                            </span>
                                        </span>
                                        <span
                                            aria-hidden
                                            className={
                                                active
                                                    ? 'text-accent/40 text-[11px]'
                                                    : 'text-text-muted/30 text-[11px]'
                                            }
                                        >
                                            →
                                        </span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </nav>
            </div>

            {/* Backdrop — click to close */}
            {open && (
                <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="md:hidden fixed inset-0 top-[57px] z-[-1] bg-black/40 backdrop-blur-[1px]"
                    tabIndex={-1}
                />
            )}
        </header>
    )
}
