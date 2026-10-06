'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signIn } from 'next-auth/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import AdminSidebar from './AdminSidebar'
import UKButton from '@/components/ui/ukbtn'

interface AdminShellProps {
    title: string
    actions?: ReactNode
    /** Optional back navigation shown left of the title (e.g. edit pages). */
    backHref?: string
    backLabel?: string
    children: ReactNode
}

function Skeleton() {
    return (
        <div className="flex h-screen items-center justify-center bg-bg">
            <div className="flex flex-col items-center gap-4">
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

    // Fail-closed: missing/empty env denies access.
    const adminId = process.env.NEXT_PUBLIC_ADMIN_GITHUB_ID ?? ''
    if (!adminId || session?.user?.githubId !== adminId) {
        return (
            <div className="flex h-screen items-center justify-center bg-bg font-mono text-[11px] tracking-[0.12em] text-text-dim">
                not authorized.
            </div>
        )
    }

    // Hide the quick-create "+" on the create pages themselves
    const isCreatePage = pathname.endsWith('/create')

    return (
        <div className="min-h-screen text-text-main">
            <AdminSidebar />

            {/* Page heading — simple, not sticky, centered like public layout */}
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-center justify-between gap-4 mt-6">
                    <div className="flex min-w-0 items-center gap-3">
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
                        <span className="truncate text-sm text-accent">
                            {title}
                        </span>
                    </div>

                    <div className="flex flex-wrap shrink-0 items-center gap-2.5">
                        {actions}
                    </div>
                </header>
            </div>

            {/* Content — public width, not sidebar layout, no sticky, mobile bottom-nav padding */}
            <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-6 sm:px-6 md:pb-8 lg:px-8">
                {children}
            </main>
        </div>
    )
}
