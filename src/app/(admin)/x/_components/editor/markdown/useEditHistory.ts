'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
    record,
    redo,
    startHistory,
    undo,
    type EditHistory,
} from './editHistory'

/** Keystrokes closer together than this become one undo step. */
const GROUP_MS = 400

/**
 * Connects the undo history to a controlled textarea. `track` groups typing
 * into one entry; `commit` records at once (before a toolbar edit).
 */
export function useEditHistory(value: string, onChange: (v: string) => void) {
    const history = useRef<EditHistory>(startHistory(value))
    const pending = useRef<ReturnType<typeof setTimeout> | null>(null)
    // Set by undo/redo; the next typed change is not recorded.
    const skipNext = useRef(false)

    const cancelPending = () => {
        if (pending.current) clearTimeout(pending.current)
        pending.current = null
    }

    useEffect(() => cancelPending, [])

    const commit = useCallback((text: string) => {
        cancelPending()
        history.current = record(history.current, text)
    }, [])

    const schedule = useCallback((text: string) => {
        cancelPending()
        pending.current = setTimeout(() => {
            pending.current = null
            history.current = record(history.current, text)
        }, GROUP_MS)
    }, [])

    /** Records a typed change, grouping fast typing. */
    const track = useCallback(
        (text: string) => {
            if (skipNext.current) skipNext.current = false
            else schedule(text)
        },
        [schedule]
    )

    const step = useCallback(
        (move: typeof undo) => {
            const result = move(history.current)
            history.current = result.history
            if (result.text === null) return
            skipNext.current = true
            onChange(result.text)
        },
        [onChange]
    )

    const undoEdit = useCallback(() => {
        // Save the draft still waiting to be grouped before stepping back.
        if (pending.current) commit(value)
        step(undo)
    }, [commit, step, value])

    const redoEdit = useCallback(() => step(redo), [step])

    return useMemo(
        () => ({ track, schedule, commit, undo: undoEdit, redo: redoEdit }),
        [track, schedule, commit, undoEdit, redoEdit]
    )
}
