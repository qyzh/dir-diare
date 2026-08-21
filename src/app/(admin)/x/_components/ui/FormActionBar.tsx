'use client'

import type { ReactNode } from 'react'

interface FormActionBarProps {
    /** Left-side meta, e.g. autosave status or character count. */
    info?: ReactNode
    /** Right-side action buttons (Save / Cancel). */
    children: ReactNode
}

/**
 * Form submit bar: fixed just above the bottom nav on mobile (<md) so the
 * primary action is always reachable while writing long content, static on
 * desktop (flows after the form grid).
 *
 * Mobile spacer ensures the fixed bar never covers the last form field.
 */
export default function FormActionBar({ info, children }: FormActionBarProps) {
    return (
        <>
            {/* Mobile spacer — matches fixed bar height */}
            <div className="h-[72px] md:hidden" aria-hidden="true" />

            <div className="fixed inset-x-0 bottom-[calc(52px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 border-t border-line bg-bg-card px-5 py-3 md:static md:bottom-auto md:z-auto md:inset-auto md:border-0 md:bg-transparent md:px-0 md:py-0 md:justify-end">
                {info && (
                    <div className="min-w-0 font-mono text-[9px] tracking-[0.08em] text-text-dim md:text-xs">
                        {info}
                    </div>
                )}
                {/* Push buttons right on mobile when no info */}
                {!info && (
                    <div
                        className="hidden md:block md:flex-1"
                        aria-hidden="true"
                    />
                )}
                <div className="flex shrink-0 items-center gap-2.5">
                    {children}
                </div>
            </div>
        </>
    )
}
