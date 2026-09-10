'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signIn } from 'next-auth/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import AuthButton from './AuthButton'
import AdminSidebar from './AdminSidebar'
import UKButton from '@/components/ui/ukbtn'
import { AUTHORIZED_USER } from '@/lib/constants'

interface AdminShellProps {
    title: string
    actions?: ReactNode
    /** Optional back navigation shown left of the title (e.g. edit pages). */
    backHref?: string
    backLabel?: string
    children: ReactNode
}

const QUICK_CREATE = [
    { href: '/x/posts/create', label: 'Post' },
    { href: '/x/noteqs/create', label: 'Note' },
    { href: '/x/songs/create', label: 'Song' },
    { href: '/x/artposts/create', label: 'Art' },
]

function Skeleton() {
    return (
        <div className="flex h-screen items-center justify-center bg-bg">
            <div className="flex flex-col items-center gap-4">
                <p className="font-mono text-[9px] tracking-[0.22em] uppercase text-accent">
                    DIR-DIARE
                </p>
                <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                        <span
                            key={i}
                            className="w-1 h-1 rounded-full bg-line"
                            style={{
                                animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                            }}
                        />
                    ))}
                </div>
            </div>
            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 0.2; transform: scale(0.8); }
                    50% { opacity: 1; transform: scale(1); }
                }
            `}</style>
        </div>
    )
}

export default function AdminShell({
    title,
    actions,
    backHref,
    backLabel,
    children,
}: AdminShellProps) {
    const { data: session, status } = useSession()
    const pathname = usePathname()
    const [quickCreateOpen, setQuickCreateOpen] = useState(false)

    if (status === 'loading') {
        return <Skeleton />
    }

    if (status === 'unauthenticated') {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-bg p-8">
                <div className="w-full max-w-[320px] border border-line bg-bg-card p-10 pb-8">
                    <p className="mb-1 font-mono text-[9px] tracking-[0.22em] uppercase text-accent">
                        DIR-DIARE
                    </p>
                    <p className="mb-7 font-mono text-[8px] tracking-[0.12em] uppercase text-text-dim">
                        /x · admin
                    </p>
                    <p className="mb-5 font-mono text-xs leading-relaxed text-text-muted">
                        Authentication required.
                    </p>
                    <UKButton onClick={() => signIn('github')}>
                        Sign in with GitHub
                    </UKButton>
                </div>
            </div>
        )
    }

    if (session?.user?.name !== AUTHORIZED_USER) {
        return (
            <div className="flex h-screen items-center justify-center bg-bg font-mono text-[11px] tracking-[0.12em] text-text-dim">
                not authorized.
            </div>
        )
    }

    // Hide the quick-create "+" on the create pages themselves
    const isCreatePage = pathname.endsWith('/create')

    return (
        <div className="min-h-screen bg-bg text-text-main">
            <div className="flex min-h-screen w-full">
                <AdminSidebar />

                <main className="flex flex-1 flex-col pb-20 md:pb-0 min-w-0">
                    {/* Sticky header */}
                    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-line bg-bg-card px-5 py-3.5 md:px-8">
                        <div className="flex items-center gap-3 min-w-0">
                            {backHref && (
                                <Link
                                    href={backHref}
                                    aria-label={`Back to ${backLabel ?? 'previous page'}`}
                                    className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-text-dim transition-colors duration-150 hover:text-accent"
                                >
                                    <HugeiconsIcon
                                        icon={ArrowLeft01Icon}
                                        size={14}
                                    />
                                    {backLabel}
                                </Link>
                            )}
                            <h1 className="truncate font-serif text-[17px] leading-tight text-accent">
                                {title}
                            </h1>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                            {actions}

                            {/* Mobile quick-create */}
                            {!isCreatePage && (
                                <div className="relative md:hidden">
                                    <button
                                        type="button"
                                        aria-label="Create new content"
                                        aria-expanded={quickCreateOpen}
                                        onClick={() =>
                                            setQuickCreateOpen((v) => !v)
                                        }
                                        className="flex h-9 w-9 cursor-pointer items-center justify-center border border-line bg-bg text-text-dim transition-colors duration-150 hover:border-accent hover:text-accent"
                                    >
                                        <HugeiconsIcon
                                            icon={Add01Icon}
                                            size={16}
                                        />
                                    </button>
                                    {quickCreateOpen && (
                                        <>
                                            {/* click-away layer */}
                                            <div
                                                className="fixed inset-0 z-20"
                                                onClick={() =>
                                                    setQuickCreateOpen(false)
                                                }
                                            />
                                            <div className="absolute right-0 z-30 mt-2 w-40 border border-line bg-bg-card py-1 shadow-lg shadow-black/40">
                                                <p className="px-3 pb-1 pt-1.5 font-mono text-[8px] uppercase tracking-[0.18em] text-text-dim">
                                                    New
                                                </p>
                                                {QUICK_CREATE.map((item) => (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        onClick={() =>
                                                            setQuickCreateOpen(
                                                                false
                                                            )
                                                        }
                                                        className="flex min-h-[36px] items-center gap-2 px-3 font-mono text-xs text-text-muted transition-colors duration-150 hover:bg-bg-hover hover:text-accent"
                                                    >
                                                        <span className="text-text-dim">
                                                            +
                                                        </span>
                                                        {item.label}
                                                    </Link>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            <AuthButton />
                        </div>
                    </header>

                    {/* Content */}
                    <div className="px-5 py-6 md:px-8 md:py-8 flex-1">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    )
}
