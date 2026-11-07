import { ReactNode } from 'react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import { ListingLine } from '@/components/shell/page-header'
import EmptyState from '../ui/EmptyState'

interface ContentListPanelProps {
    /** The listing command shown above the rows, e.g. `ls ~/w`. */
    command: string
    /** What the listing holds, e.g. "15 posts". */
    count?: string | null
    error?: string | null
    isLoading: boolean
    isEmpty: boolean
    emptyText: string
    /** Optional hint under the empty message */
    emptyHint?: string
    /** Optional icon for the empty state */
    emptyIcon?: IconSvgObject
    /** Optional CTA rendered inside the empty state */
    emptyAction?: ReactNode
    children: ReactNode
}

function SkeletonRows() {
    return (
        <div aria-busy="true" aria-label="Loading">
            {[80, 65, 90, 55, 75].map((w, i) => (
                <div
                    key={i}
                    className="flex h-[62px] items-center gap-4 border-b border-line/60 px-3"
                >
                    <span className="h-2 w-2 rounded-full bg-bg-hover" />
                    <div
                        className="h-3 bg-bg-hover motion-safe:animate-pulse"
                        style={{
                            width: `${w}%`,
                            animationDelay: `${i * 0.1}s`,
                        }}
                    />
                </div>
            ))}
        </div>
    )
}

export default function ContentListPanel({
    command,
    count,
    error,
    isLoading,
    isEmpty,
    emptyText,
    emptyHint,
    emptyIcon,
    emptyAction,
    children,
}: ContentListPanelProps) {
    return (
        <section>
            <ListingLine command={command} count={count} className="mt-6" />
            <div className="mt-1">
                {isLoading ? (
                    <SkeletonRows />
                ) : error ? (
                    <p role="alert" className="py-6 text-sm text-danger">
                        {error}
                    </p>
                ) : isEmpty ? (
                    <div className="pt-4">
                        <EmptyState
                            icon={emptyIcon}
                            message={emptyText}
                            hint={emptyHint}
                            action={emptyAction}
                        />
                    </div>
                ) : (
                    children
                )}
            </div>
        </section>
    )
}
