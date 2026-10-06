'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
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
} from '@hugeicons/core-free-icons'
import { signOut } from 'next-auth/react'

const NAV_ITEMS = [
    { href: '/x', label: 'Dashboard', exact: true, icon: GridViewIcon },
    { href: '/x/posts', label: 'Posts', exact: false, icon: File01Icon },
    { href: '/x/noteqs', label: 'Notes', exact: false, icon: Note01Icon },
    { href: '/x/songs', label: 'Songs', exact: false, icon: MusicNote01Icon },
    { href: '/x/artposts', label: 'Art', exact: false, icon: Image01Icon },
    { href: '/x/images', label: 'Images', exact: false, icon: ImageUploadIcon },
    { href: '/x/tags', label: 'Tags', exact: false, icon: Tag01Icon },
]

export default function AdminSidebar() {
    const pathname = usePathname()

    const isActive = (href: string, exact: boolean) =>
        exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`)

    return (
        <>
            {/* Mobile: fixed bottom nav — simple, non-sticky logic, keeps 44px hit area */}
            <nav className="flex md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-bg">
                {NAV_ITEMS.map((item) => {
                    const active = isActive(item.href, item.exact)
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={[
                                'flex-1 flex flex-col items-center justify-center gap-1 py-2.5 pb-safe',
                                'text-[9px] font-mono tracking-[0.08em] uppercase',
                                'border-t-[2px] transition-colors duration-150',
                                active
                                    ? 'border-t-accent bg-bg-hover text-accent'
                                    : 'border-t-transparent text-text-dim hover:text-text-muted',
                            ].join(' ')}
                        >
                            <HugeiconsIcon
                                icon={item.icon}
                                size={15}
                                className={
                                    active ? 'opacity-100' : 'opacity-50'
                                }
                            />
                            {item.label}
                        </Link>
                    )
                })}
                <button
                    type="button"
                    aria-label="Sign out"
                    onClick={() => signOut()}
                    className="flex-1 flex flex-col items-center justify-center gap-1 py-2.5 pb-safe text-[9px] font-mono tracking-[0.08em] uppercase border-t-[2px] border-t-transparent text-text-dim hover:text-danger transition-colors duration-150"
                >
                    <HugeiconsIcon
                        icon={Logout01Icon}
                        size={15}
                        className="opacity-50"
                    />
                    Out
                </button>
            </nav>

            {/* Desktop: horizontal top bar — mirrors public site-shell width, no sticky */}
            <div className="hidden md:block border-b border-line/60 bg-bg">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3 lg:px-8">
                    <nav
                        aria-label="Admin primary"
                        className="flex items-center gap-1"
                    >
                        {NAV_ITEMS.map((item) => {
                            const active = isActive(item.href, item.exact)
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={[
                                        'inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5',
                                        'font-mono text-[11px] tracking-[0.04em] transition-colors duration-150',
                                        active
                                            ? 'border-accent/30 bg-bg-card text-accent'
                                            : 'border-transparent text-text-muted hover:bg-bg-card hover:text-text-mid',
                                    ].join(' ')}
                                >
                                    <HugeiconsIcon
                                        icon={item.icon}
                                        size={15}
                                        className={
                                            active
                                                ? 'opacity-100'
                                                : 'opacity-60'
                                        }
                                    />
                                    {item.label}
                                </Link>
                            )
                        })}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/"
                            target="_blank"
                            aria-label="View site"
                            className="inline-flex h-8 w-8 items-center justify-center border border-transparent text-text-dim transition-colors duration-150 hover:border-line hover:bg-bg-card hover:text-text-muted"
                        >
                            <HugeiconsIcon
                                icon={ArrowUpRight01Icon}
                                size={14}
                            />
                        </Link>
                        <button
                            type="button"
                            aria-label="Sign out"
                            onClick={() => signOut()}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-transparent text-text-dim transition-colors duration-150 hover:border-line hover:bg-bg-card hover:text-danger"
                        >
                            <HugeiconsIcon icon={Logout01Icon} size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}
