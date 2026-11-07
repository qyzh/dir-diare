'use client'

import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Placement } from '@/lib/shared/popover-placement'

/** A full-screen layer above the page that only its panel can be clicked in. */
export function FloatingLayer({ children }: { children: ReactNode }) {
    return createPortal(
        <div className="pointer-events-none fixed inset-0 z-[300]">
            {children}
        </div>,
        document.body
    )
}

/**
 * Where a floating panel sits. Until it has been measured and placed it stays
 * hidden at the corner, so it never flashes in the wrong spot.
 */
export function placedStyle(
    placement: Placement | null,
    { limitHeight = false } = {}
): CSSProperties {
    if (!placement) return { top: 0, left: 0, visibility: 'hidden' }
    return {
        top: placement.top,
        left: placement.left,
        ...(limitHeight ? { maxHeight: placement.maxHeight } : {}),
    }
}
