'use client'

import { createPortal } from 'react-dom'

const SURFACE = {
    header: 'bg-bg-header',
    hover: 'bg-bg-hover',
} as const

/** A short confirmation after a share action, bottom on phones, top right above. */
export function ShareToast({
    message,
    surface,
}: {
    message: string | null
    surface: keyof typeof SURFACE
}) {
    if (!message) return null
    return createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[300] flex justify-center px-4 sm:inset-x-auto sm:top-20 sm:right-6 sm:bottom-auto sm:px-0">
            <div
                className={`max-w-full border border-line ${SURFACE[surface]} px-3 py-2 text-center font-mono text-[11px] tracking-wide text-text-main animate-[toast-in_200ms_ease-out]`}
            >
                {message}
            </div>
        </div>,
        document.body
    )
}
