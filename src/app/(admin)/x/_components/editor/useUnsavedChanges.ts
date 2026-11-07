'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const LEAVE_MESSAGE = 'You have unsaved changes. Leave without saving?'

/**
 * Tracks whether a form differs from what was last saved, and guards
 * against losing it: closing the tab or clicking a link inside the app asks
 * first. Pass every editable value; the baseline is taken on first render,
 * so mount the form once its data has loaded.
 */
export function useUnsavedChanges(values: unknown) {
    const current = JSON.stringify(values)
    const [baseline, setBaseline] = useState(current)
    const dirty = current !== baseline
    const dirtyRef = useRef(dirty)
    dirtyRef.current = dirty

    /** Call after a successful save with the values that were saved. */
    const markSaved = useCallback((saved: unknown) => {
        setBaseline(JSON.stringify(saved))
    }, [])

    useEffect(() => {
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!dirtyRef.current) return
            e.preventDefault()
        }
        const onClick = (e: MouseEvent) => {
            if (!dirtyRef.current || e.defaultPrevented) return
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
            const anchor = (e.target as Element | null)?.closest?.('a[href]')
            if (!anchor || anchor.getAttribute('target') === '_blank') return
            const href = anchor.getAttribute('href') ?? ''
            if (!href.startsWith('/') || href.startsWith('#')) return
            if (!window.confirm(LEAVE_MESSAGE)) {
                e.preventDefault()
                e.stopPropagation()
            }
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        document.addEventListener('click', onClick, true)
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload)
            document.removeEventListener('click', onClick, true)
        }
    }, [])

    return { dirty, markSaved }
}
