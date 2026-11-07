'use client'

import { useEffect, useRef, useState } from 'react'

export type AutoSaveStatus = 'idle' | 'pending' | 'saved'

/**
 * Writes the text to localStorage two seconds after typing stops and reports
 * the status for the editor's status bar.
 */
export function useDraftAutosave(value: string, autoSaveKey?: string) {
    const [status, setStatus] = useState<AutoSaveStatus>('idle')
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const key =
        typeof window !== 'undefined'
            ? `md-autosave:${autoSaveKey ?? window.location.pathname}`
            : null

    useEffect(() => {
        if (!key) return
        setStatus('pending')
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => {
            try {
                localStorage.setItem(
                    key,
                    JSON.stringify({ value, savedAt: Date.now() })
                )
                setStatus('saved')
                setTimeout(() => setStatus('idle'), 3000)
            } catch {
                // Storage full or unavailable: autosave is best effort.
            }
        }, 2000)
        return () => {
            if (timer.current) clearTimeout(timer.current)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value])

    return status
}
