'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { browserDrafts, draftToOffer, type Draft } from './draftStore'

export type AutoSaveStatus = 'idle' | 'pending' | 'saved'

const WRITE_DELAY_MS = 2000
const SAVED_LABEL_MS = 3000

/**
 * Keeps an unsaved draft of the text in the browser, two seconds after typing
 * stops, and offers it back when the editor opens with different text. A draft
 * exists only while the text differs from what the editor loaded.
 */
export function useDraftAutosave(value: string, draftKey?: string) {
    const [status, setStatus] = useState<AutoSaveStatus>('idle')
    const [offer, setOffer] = useState<Draft | null>(null)
    const loaded = useRef(value)
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    // Nothing has been typed yet; the stored draft must survive until offered.
    const untouched = useRef(true)

    useEffect(() => {
        if (!draftKey) return
        const draft = browserDrafts.read(draftKey)
        const worth = draftToOffer(draft, loaded.current)
        if (worth) setOffer(worth)
        else if (draft) browserDrafts.remove(draftKey)
    }, [draftKey])

    useEffect(() => {
        if (!draftKey || offer) return
        if (timer.current) clearTimeout(timer.current)
        if (value === loaded.current) {
            // Typing back to the loaded text leaves nothing worth keeping.
            if (!untouched.current) browserDrafts.remove(draftKey)
            return
        }
        untouched.current = false
        setStatus('pending')
        timer.current = setTimeout(() => {
            browserDrafts.write(draftKey, value, Date.now())
            setStatus('saved')
            timer.current = setTimeout(() => setStatus('idle'), SAVED_LABEL_MS)
        }, WRITE_DELAY_MS)
        return () => {
            if (timer.current) clearTimeout(timer.current)
        }
    }, [draftKey, value, offer])

    /** Hands back the offered text and stops offering it. */
    const restore = useCallback((): string | null => {
        const text = offer?.text ?? null
        setOffer(null)
        return text
    }, [offer])

    const discard = useCallback(() => {
        if (draftKey) browserDrafts.remove(draftKey)
        setOffer(null)
    }, [draftKey])

    return { status, offer, restore, discard }
}
