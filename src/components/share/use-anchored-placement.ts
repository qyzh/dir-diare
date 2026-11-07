'use client'

import { type RefObject, useCallback, useLayoutEffect, useState } from 'react'
import {
    computeMenuPlacement,
    samePlacement,
    type Placement,
    type TriggerRect,
} from '@/lib/shared/popover-placement'

/**
 * Keeps an open panel next to its anchor: measured on open, again whenever
 * `getAnchor` changes, and on resize or rotation (and scroll, when asked).
 * Returns the placement and the panel's measured width.
 */
export function useAnchoredPlacement(
    open: boolean,
    panelRef: RefObject<HTMLElement | null>,
    getAnchor: () => TriggerRect | null,
    { followScroll = false } = {}
) {
    const [placement, setPlacement] = useState<Placement | null>(null)
    const [panelWidth, setPanelWidth] = useState(0)

    const measure = useCallback(() => {
        const panel = panelRef.current
        const anchor = getAnchor()
        if (!panel || !anchor) return
        const m = panel.getBoundingClientRect()
        const next = computeMenuPlacement({
            trigger: anchor,
            menu: { width: m.width, height: m.height },
            viewport: { width: window.innerWidth, height: window.innerHeight },
        })
        setPlacement((prev) => (samePlacement(prev, next) ? prev : next))
        setPanelWidth(m.width)
    }, [panelRef, getAnchor])

    useLayoutEffect(() => {
        if (!open) {
            setPlacement(null)
            return
        }
        measure()
        let frame = 0
        const reanchor = () => {
            if (frame) return
            frame = window.requestAnimationFrame(() => {
                frame = 0
                measure()
            })
        }
        window.addEventListener('resize', reanchor)
        window.addEventListener('orientationchange', reanchor)
        if (followScroll) window.addEventListener('scroll', reanchor, true)
        return () => {
            if (frame) window.cancelAnimationFrame(frame)
            window.removeEventListener('resize', reanchor)
            window.removeEventListener('orientationchange', reanchor)
            if (followScroll)
                window.removeEventListener('scroll', reanchor, true)
        }
    }, [open, measure, followScroll])

    return { placement, panelWidth }
}
