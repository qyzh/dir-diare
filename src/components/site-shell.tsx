'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TStagger, TStaggerLine } from '@/components/t-stagger'

const menulinks = [
    { label: 'Journal', href: '/w' },
    { label: 'Quotes', href: '/n' },
    { label: 'Songs', href: '/m' },
    { label: 'Projects', href: '/l' },
    { label: 'Gallery', href: '/g' },
    { label: 'About', href: '/about' },
]

function isActive(pathname: string, href: string) {
    if (href === '/about') return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
}

export default function SiteShell() {
    const pathname = usePathname()

    return (
        <header
            id="flex-header"
            className="flex flex-col items-start gap-3 sm:gap-4 py-5 sm:py-6 border-b border-line/60 mb-6 sm:mb-8"
        >
            <TStagger delay={0}>
                <TStaggerLine index={1} className="block">
                    <Link
                        href="/"
                        className="group inline-flex items-baseline gap-2 text-text-bright hover:text-accent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg rounded-[1px]"
                        aria-label="dir-diare — home"
                    >
                        <span className="font-serif text-[22px] sm:text-2xl tracking-[0.14em] leading-none">
                            dir-diare
                        </span>
                        <span className="hidden sm:inline text-[10px] tracking-[0.18em] uppercase text-text-muted group-hover:text-accent/70 transition-colors">
                            — a mental dump folder
                        </span>
                    </Link>
                </TStaggerLine>
                <TStaggerLine index={2} className="block pt-3 sm:pt-4">
                    <nav aria-label="Primary" className="w-full">
                        <ul className="flex flex-wrap gap-x-1 gap-y-1.5 sm:gap-x-1.5 sm:gap-y-2">
                            {menulinks.map((link) => {
                                const active = isActive(
                                    pathname ?? '',
                                    link.href
                                )
                                return (
                                    <li key={link.href} className="list-none">
                                        <Link
                                            href={link.href}
                                            aria-current={
                                                active ? 'page' : undefined
                                            }
                                            className={[
                                                'inline-flex items-center justify-center',
                                                'min-h-[32px] sm:min-h-[30px] px-2.5 sm:px-3',
                                                'rounded-[2px] border text-[13px] sm:text-sm leading-none tracking-wide',
                                                'font-body transition-colors duration-200',
                                                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg',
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
                                        </Link>
                                    </li>
                                )
                            })}
                        </ul>
                    </nav>
                </TStaggerLine>
            </TStagger>
        </header>
    )
}
