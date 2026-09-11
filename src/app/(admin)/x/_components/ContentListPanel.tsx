import { ReactNode } from 'react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import EmptyState from './ui/EmptyState'

interface ContentListPanelProps {
    title: string
    actions?: ReactNode
    error?: string | null
    isLoading: boolean
    isEmpty: boolean
    emptyText: string
    /** Optional icon for the empty state */
    emptyIcon?: IconSvgObject
    /** Optional CTA rendered inside the empty state */
    emptyAction?: ReactNode
    children: ReactNode
    /** When true, body has no default padding (for tight lists like dashboard recents) */
    compactBody?: boolean
}

function SkeletonRows() {
    return (
        <div className="space-y-2">
            {[80, 65, 90, 55, 75].map((w, i) => (
                <div
                    key={i}
                    className="flex h-14 items-center gap-3 border border-line bg-bg px-3"
                >
                    <div
                        className="h-2.5 rounded-[1px] bg-bg-hover"
                        style={{
                            width: `${w}%`,
                            animation: 'shimmer 1.5s ease-in-out infinite',
                            animationDelay: `${i * 0.1}s`,
                        }}
                    />
                </div>
            ))}
            <style>{`
                @keyframes shimmer {
                    0%, 100% { opacity: 0.4; }
                    50% { opacity: 0.8; }
                }
            `}</style>
        </div>
    )
}

export default function ContentListPanel({
    title,
    actions,
    error,
    isLoading,
    isEmpty,
    emptyText,
    emptyIcon,
    emptyAction,
    children,
    compactBody = false,
}: ContentListPanelProps) {
    return (
        <section className="rounded-[2px] border border-line bg-bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-[18px] py-[14px]">
                <h2 className="font-mono text-[9px] tracking-[0.2em] uppercase text-accent">
                    {title}
                </h2>
                {actions}
            </div>

            <div className={compactBody ? '' : 'px-[18px] py-4'}>
                {isLoading ? (
                    <SkeletonRows />
                ) : error ? (
                    <p className="font-mono text-xs text-danger">{error}</p>
                ) : isEmpty ? (
                    <EmptyState
                        icon={emptyIcon}
                        message={emptyText}
                        action={emptyAction}
                    />
                ) : (
                    children
                )}
            </div>
        </section>
    )
}
