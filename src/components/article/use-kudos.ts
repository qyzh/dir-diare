'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchKudos, sendKudosToggle } from '@/lib/client/kudos-api'

const COOLDOWN_MS = 3000

/**
 * Kudos for one Post as the reader sees it. A press shows its result at once
 * and rolls back if the server disagrees or refuses; a rate limit also pauses
 * the button for three seconds. `drawing` is true while a new heart is drawn.
 */
export function useKudos(slug: string, initialCount: number) {
    const [count, setCount] = useState(initialCount)
    const [sent, setSent] = useState(false)
    const [drawing, setDrawing] = useState(false)
    const [cooldown, setCooldown] = useState(false)
    const inFlight = useRef(false)
    const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        let cancelled = false
        void fetchKudos(slug).then((result) => {
            if (cancelled || result.kind !== 'ok') return
            setCount(result.kudos)
            setSent(result.sent)
        })
        return () => {
            cancelled = true
        }
    }, [slug])

    useEffect(
        () => () => {
            if (cooldownTimer.current) clearTimeout(cooldownTimer.current)
        },
        []
    )

    const toggle = useCallback(async () => {
        if (inFlight.current || cooldown) return
        inFlight.current = true

        const nextSent = !sent
        // Only sending is drawn; taking kudos back just fades the ink.
        setDrawing(nextSent)
        setCount((c) => Math.max(0, c + (nextSent ? 1 : -1)))
        setSent(nextSent)

        const result = await sendKudosToggle(slug)
        if (result.kind === 'ok') {
            setCount(result.kudos)
            setSent(result.sent)
        } else {
            if (result.kind === 'rate-limited') {
                setCooldown(true)
                cooldownTimer.current = setTimeout(
                    () => setCooldown(false),
                    COOLDOWN_MS
                )
            }
            setCount((c) => Math.max(0, c + (nextSent ? -1 : 1)))
            setSent(!nextSent)
            setDrawing(false)
        }
        inFlight.current = false
    }, [slug, sent, cooldown])

    return { count, sent, drawing, cooldown, toggle }
}
