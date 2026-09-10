'use client'

import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
    icon?: IconSvgObject
    message: string
    hint?: string
    action?: ReactNode
}

/** Friendly empty state with optional CTA — replaces bare "No items yet." text. */
export default function EmptyState({
    icon: Icon,
    message,
    hint,
    action,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 border border-dashed border-line bg-bg px-6 py-10 text-center">
            {Icon && (
                <HugeiconsIcon
                    icon={Icon}
                    size={22}
                    strokeWidth={1.5}
                    className="mb-1 text-text-muted"
                />
            )}
            <p className="font-mono text-xs tracking-[0.06em] text-text-mid">
                {message}
            </p>
            {hint && (
                <p className="max-w-xs font-mono text-[10px] leading-relaxed text-text-dim">
                    {hint}
                </p>
            )}
            {action && <div className="mt-3">{action}</div>}
        </div>
    )
}
