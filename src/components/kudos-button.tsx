'use client'
import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon } from '@hugeicons/core-free-icons'

export default function KudosButton({
    slug,
    initialCount,
}: {
    slug: string
    initialCount: number
}) {
    const [count, setCount] = useState(initialCount)
    const [sent, setSent] = useState(false)
    const [bounce, setBounce] = useState(false)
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
        setBounce(true)
        setTimeout(() => setBounce(false), 400)

        const nextSent = !sent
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
                'group inline-flex items-center gap-1.5',
                'h-8 px-3',
                'font-body text-[11px] tracking-wide',
                'border transition-colors duration-200',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500',
                cooldown && 'pointer-events-none opacity-50',
                sent
                    ? 'border-solid border-neutral-500 text-neutral-200'
                    : 'border-dashed border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200 cursor-pointer',
            ].join(' ')}
        >
            <HugeiconsIcon
                icon={FavouriteIcon}
                size={14}
                className={[
                    'transition-all duration-200',
                    sent
                        ? 'text-neutral-200'
                        : 'text-neutral-400 group-hover:text-neutral-200',
                    bounce ? 'scale-125' : 'scale-100',
                ].join(' ')}
            />
            {count > 0 && (
                <span
                    className={[
                        'tabular-nums transition-colors duration-200',
                        sent ? 'text-neutral-200' : 'text-neutral-400',
                    ].join(' ')}
                >
                    {count}
                </span>
            )}
        </button>
    )
}
