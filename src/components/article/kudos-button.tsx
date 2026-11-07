'use client'
import { useEffect, useRef, useState } from 'react'

/** A heart as a pen would draw it: a little off true. */
const HEART =
    'M15 25C8 20 3 14.5 3.5 9.5C4 5 8.5 3 12 5.5C13.5 6.5 14.5 8 15 9C15.5 8 17 6.3 19 5.3C23 3.3 27 5.5 26.5 10C26 15 21.5 20 15 25Z'
/** The second, lighter pass along the left lobe, as if gone over once more. */
const HEART_SECOND_PASS =
    'M14.6 24C8.5 19.5 4.5 14.6 4.8 10.2C5.2 6.6 8.6 5.2 11.4 7.2'

export default function KudosButton({
    slug,
    initialCount,
}: {
    slug: string
    initialCount: number
}) {
    const [count, setCount] = useState(initialCount)
    const [sent, setSent] = useState(false)
    const [drawing, setDrawing] = useState(false)
    const [cooldown, setCooldown] = useState(false)
    const inFlight = useRef(false)

    useEffect(() => {
        let cancelled = false
        fetch(`/api/posts/${slug}/kudos`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!cancelled && data) {
                    setCount(data.kudos)
                    setSent(Boolean(data.sent))
                }
            })
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [slug])

    const handleKudos = async () => {
        if (inFlight.current || cooldown) return
        inFlight.current = true

        const nextSent = !sent
        // Only sending is drawn; taking kudos back just fades the ink.
        setDrawing(nextSent)
        setCount((c) => Math.max(0, c + (nextSent ? 1 : -1)))
        setSent(nextSent)

        try {
            const res = await fetch(`/api/posts/${slug}/kudos`, {
                method: 'POST',
            })
            if (res.status === 429) {
                setCooldown(true)
                setTimeout(() => setCooldown(false), 3000)
                throw new Error('rate limited')
            }
            if (!res.ok) throw new Error('failed')
            const data = await res.json()
            setCount(data.kudos)
            setSent(Boolean(data.sent))
        } catch {
            setCount((c) => Math.max(0, c + (nextSent ? -1 : 1)))
            setSent(!nextSent)
            setDrawing(false)
        } finally {
            inFlight.current = false
        }
    }

    return (
        <button
            type="button"
            onClick={handleKudos}
            disabled={cooldown}
            aria-pressed={sent}
            aria-label={sent ? `Remove kudos (${count})` : 'Send kudos'}
            title={sent ? 'Click to remove kudos' : 'Send kudos'}
            className={[
                'group inline-flex h-11 items-center gap-2 px-1.5',
                'transition-colors duration-200',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50',
                cooldown && 'pointer-events-none opacity-50',
                sent
                    ? 'text-accent'
                    : 'cursor-pointer text-text-dim hover:text-accent',
            ]
                .filter(Boolean)
                .join(' ')}
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 30 28"
                className={`kudos-heart h-7 w-[30px] overflow-visible${drawing ? ' is-drawing' : ''}`}
            >
                {sent && <path className="kudos-heart__fill" d={HEART} />}
                <path className="kudos-heart__line" pathLength={1} d={HEART} />
                {sent && (
                    <path
                        className="kudos-heart__second"
                        pathLength={1}
                        d={HEART_SECOND_PASS}
                    />
                )}
            </svg>
            {count > 0 && (
                <span
                    className="inline-block -rotate-3 text-[1.75rem] leading-none transition-colors duration-200"
                    style={{ fontFamily: 'var(--font-reenie-beanie), cursive' }}
                >
                    {count}
                </span>
            )}
        </button>
    )
}
