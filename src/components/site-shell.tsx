'use client'

import Image from 'next/image'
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
            className="sticky top-0 z-40 w-full border-b border-line/60 bg-[#121212]"
        >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 px-4 sm:px-8 py-2.5 sm:py-3">
                <TStagger delay={0} className="w-full">
                    <TStaggerLine
                        index={1}
                        className="flex items-center justify-between gap-4"
                    >
                        <Link
                            href="/"
                            className="group inline-flex items-baseline gap-2 shrink-0 text-text-bright hover:text-accent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121212] rounded-[1px]"
                            aria-label="dir-diare — home"
                        >
                            <span className="font-serif text-[18px] sm:text-xl tracking-[0.14em] leading-none">
                                dir-diare
                            </span>
                            <span className="hidden lg:inline text-[10px] tracking-[0.18em] uppercase text-text-muted group-hover:text-accent/70 transition-colors">
                                — a mental dump folder
                            </span>
                        </Link>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <nav
                                aria-label="Primary"
                                className="flex items-center"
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
                                                        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-[#121212]',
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
                            <Image
                                src="/images/dircrystal.png"
                                alt=""
                                width={28}
                                height={33}
                                className="hidden sm:block h-7 w-7 shrink-0 object-contain [image-rendering:pixelated]"
                                aria-hidden
                            />
                        </div>
                    </TStaggerLine>
                </TStagger>
            </div>
        </header>
    )
}
