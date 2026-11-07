'use client'

import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import {
    SELECTION_SETTLE_MS,
    anchorInView,
    sameSelection,
    shareableSelection,
    type SelectedPassage,
} from '@/lib/shared/selection-share'
import type { TriggerRect } from '@/lib/shared/popover-placement'

/** The passage selected inside `container`, with the line the menu hangs from. */
function readSelection(containerSelector: string): SelectedPassage | null {
    const container = document.querySelector(containerSelector)
    const sel = window.getSelection()
    if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0)
        return null
    const range = sel.getRangeAt(0)
    if (!container.contains(range.commonAncestorContainer)) return null
    const text = shareableSelection(range.toString())
    if (!text) return null
    const rects = range.getClientRects()
    if (!rects.length) return null
    const last = rects[rects.length - 1]
    return {
        text,
        anchor: {
            top: last.top,
            left: last.left,
            right: last.right,
            bottom: last.bottom,
        },
    }
}

function inView(anchor: TriggerRect): boolean {
    return anchorInView(anchor, {
        width: window.innerWidth,
        height: window.innerHeight,
    })
}

/**
 * Follows a passage the reader selects inside `containerSelector`.
 *
 * It waits for the selection to settle, so a menu never opens under a pointer
 * that is still dragging. Scrolling moves the anchor with the passage; it is
 * dropped only when the passage leaves the screen or the selection is
 * cleared. While `hold` runs an action, selection changes are ignored, and a
 * press inside `panelRef` keeps the passage until the click lands.
 */
export function useSelectionAnchor(
    containerSelector: string,
    panelRef: RefObject<HTMLElement | null>,
    enabled: boolean
) {
    const [selected, setSelected] = useState<SelectedPassage | null>(null)
    const settleRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const frameRef = useRef(0)
    // A mouse or pen button is down, so the selection may still be changing.
    const pressedRef = useRef(false)
    // The pointer went down on the panel; some browsers clear the selection
    // when a button is pressed, and the panel must survive until the click.
    const inPanelRef = useRef(false)
    const actionGuardRef = useRef(false)

    /** Drops the passage and the selection behind it. */
    const dismiss = useCallback(() => {
        setSelected(null)
        window.getSelection()?.removeAllRanges()
    }, [])

    /** Runs a share action without the selection changing under it. */
    const hold = useCallback(async (action: () => Promise<void>) => {
        actionGuardRef.current = true
        try {
            await action()
        } finally {
            actionGuardRef.current = false
        }
    }, [])

    useEffect(() => {
        if (!enabled) return
        const paused = () =>
            actionGuardRef.current || pressedRef.current || inPanelRef.current

        const sync = () => {
            if (paused()) return
            const next = readSelection(containerSelector)
            if (!next || !inView(next.anchor)) {
                setSelected(null)
                return
            }
            setSelected((prev) => (sameSelection(prev, next) ? prev : next))
        }

        const settle = (delay: number) => {
            if (settleRef.current) clearTimeout(settleRef.current)
            settleRef.current = setTimeout(sync, delay)
        }

        const onSelectionChange = () => {
            const sel = window.getSelection()
            // A cleared selection takes the passage with it right away.
            settle(!sel || sel.isCollapsed ? 0 : SELECTION_SETTLE_MS)
        }

        const onPointerDown = (e: PointerEvent) => {
            if (panelRef.current?.contains(e.target as Node)) {
                inPanelRef.current = true
                return
            }
            if (e.pointerType === 'touch') return
            // A mouse press elsewhere starts a new selection or clears the old
            // one; either way the old passage is gone. A touch is left alone:
            // it may be a scroll, and a tap that clears the selection arrives
            // as a selection change.
            pressedRef.current = true
            setSelected(null)
        }

        const onPointerEnd = () => {
            pressedRef.current = false
            inPanelRef.current = false
            settle(60)
        }

        // The anchor is a viewport rect, so scrolling moves it. Follow the
        // passage instead of closing, let go once its line is off screen, and
        // bring it back when the passage scrolls into view again.
        const onScroll = () => {
            if (frameRef.current) return
            frameRef.current = requestAnimationFrame(() => {
                frameRef.current = 0
                if (paused()) return
                const next = readSelection(containerSelector)
                setSelected((prev) => {
                    if (!next || !inView(next.anchor)) return null
                    return sameSelection(prev, next) ? prev : next
                })
            })
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') dismiss()
        }

        document.addEventListener('selectionchange', onSelectionChange)
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('pointerup', onPointerEnd)
        document.addEventListener('pointercancel', onPointerEnd)
        document.addEventListener('keydown', onKeyDown)
        window.addEventListener('scroll', onScroll, {
            capture: true,
            passive: true,
        })

        return () => {
            if (settleRef.current) clearTimeout(settleRef.current)
            if (frameRef.current) cancelAnimationFrame(frameRef.current)
            document.removeEventListener('selectionchange', onSelectionChange)
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('pointerup', onPointerEnd)
            document.removeEventListener('pointercancel', onPointerEnd)
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('scroll', onScroll, { capture: true })
        }
    }, [enabled, containerSelector, panelRef, dismiss])

    return { selected, dismiss, hold }
}
