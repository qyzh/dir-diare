'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { useSession, signIn } from 'next-auth/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import Button from '@/components/ui/button'
import AdminSidebar from './AdminSidebar'

interface AdminShellProps {
    title: string
    /** A handwritten aside under the title, e.g. "12 live, 3 drafts". */
    note?: string | null
    actions?: ReactNode
    /** Optional back navigation shown above the title (e.g. edit pages). */
    backHref?: string
    backLabel?: string
    /**
     * `page` is a list or overview with a header; `editor` hands the whole
     * area to the page (the rail shrinks to icons so writing keeps its width).
     */
    variant?: 'page' | 'editor'
    children: ReactNode
}

function Skeleton() {
    return (
        <div className="flex h-screen items-center justify-center bg-bg">
            <div className="flex items-center gap-1.5" aria-label="Loading">
                {[0, 1, 2].map((i) => (
                    <span
                        key={i}
                        className="h-1 w-1 rounded-full bg-line"
                        style={{
                            animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                        }}
                    />
                ))}
            </div>
            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 0.2; transform: scale(0.8); }
                    50% { opacity: 1; transform: scale(1); }
                }
                @media (prefers-reduced-motion: reduce) {
                    [aria-label='Loading'] span { animation: none !important; opacity: 0.6; }
                }
            `}</style>
        </div>
    )
}

export default function AdminShell({
    title,
    note,
    actions,
    backHref,
    backLabel,
    variant = 'page',
    children,
}: AdminShellProps) {
    const { data: session, status } = useSession()

    if (status === 'loading') {
        return <Skeleton />
    }

    if (status === 'unauthenticated') {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-bg p-8">
                <div className="w-full max-w-xs border border-line bg-bg-card p-8">
                    <p className="font-serif text-xl text-text-bright">
                        dir<span className="text-accent">—</span>diare{' '}
                        <span className="font-body text-sm text-text-muted">
                            /x
                        </span>
                    </p>
                    <p className="mb-6 mt-3 text-sm leading-relaxed text-text-mid">
                        Sign in with the admin GitHub account to manage content.
                    </p>
                    <Button onClick={() => signIn('github')}>
                        Sign in with GitHub
                    </Button>
                </div>
            </div>
        )
    }

    // Fail-closed: missing/empty env denies access.
    const adminId = process.env.NEXT_PUBLIC_ADMIN_GITHUB_ID ?? ''
    if (!adminId || session?.user?.githubId !== adminId) {
        return (
            <div className="flex h-screen items-center justify-center bg-bg px-6 text-center text-sm text-text-dim">
                This account can&apos;t manage this site.
            </div>
        )
    }

    if (variant === 'editor') {
        return (
            <div className="flex min-h-screen text-text-main">
                <AdminSidebar compact />
                <div className="flex min-w-0 flex-1 flex-col pb-[var(--admin-tabbar-h)] md:pb-0">
                    {children}
                </div>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen text-text-main">
            <AdminSidebar />
            <div className="min-w-0 flex-1 pb-[var(--admin-tabbar-h)] md:pb-0">
                <header className="admin-paper relative isolate">
                    <div className="mx-auto max-w-5xl px-4 pb-6 pt-8 sm:px-8 md:pt-12">
                        {backHref && (
                            <Link
                                href={backHref}
                                aria-label={`Back to ${backLabel ?? 'previous page'}`}
                                className="mb-3 inline-flex min-h-8 pointer-coarse:min-h-11 items-center gap-1 text-sm text-text-dim transition-colors duration-150 hover:text-accent"
                            >
                                <HugeiconsIcon
                                    icon={ArrowLeft01Icon}
                                    size={14}
                                />
                                {backLabel}
                            </Link>
                        )}
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                            <div className="min-w-0">
                                <h1 className="font-serif text-4xl leading-[0.95] tracking-tight text-text-bright sm:text-5xl">
                                    {title}
                                </h1>
                                {note ? (
                                    <p
                                        className="mt-2 -rotate-2 text-[1.5rem] leading-[1.05] text-accent/85"
                                        style={{
                                            fontFamily:
                                                'var(--font-reenie-beanie), cursive',
                                        }}
                                    >
                                        {note}
                                    </p>
                                ) : null}
                            </div>
                            {actions ? (
                                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                                    {actions}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-8">
                    {children}
                </main>
            </div>
        </div>
    )
}
