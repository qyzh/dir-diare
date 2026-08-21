'use client'
import { useState, useEffect } from 'react'
import { Heart } from 'pixelarticons/react'

export default function KudosButton({
    slug,
    initialCount,
}: {
    slug: string
    initialCount: number
}) {
    const storageKey = `kudos_sent_${slug}`
    const [count, setCount] = useState(initialCount)
    const [sent, setSent] = useState(false)
    const [bounce, setBounce] = useState(false)

    useEffect(() => {
        setSent(localStorage.getItem(storageKey) === '1')
    }, [storageKey])

    const handleKudos = async () => {
        if (sent) return
        setBounce(true)
        setTimeout(() => setBounce(false), 400)
        setCount((c) => c + 1)
        setSent(true)
        localStorage.setItem(storageKey, '1')
        try {
            const res = await fetch(`/api/posts/${slug}/kudos`, {
                method: 'POST',
            })
            if (!res.ok) throw new Error('failed')
            const data = await res.json()
            setCount(data.kudos)
        } catch {
            setCount((c) => c - 1)
            setSent(false)
            localStorage.removeItem(storageKey)
        }
    }

    return (
        <button
            type="button"
            onClick={handleKudos}
            disabled={sent}
            aria-label={sent ? `Kudos sent (${count})` : 'Send kudos'}
            className={[
                'group inline-flex items-center gap-1.5',
                'h-8 px-3',
                'font-body text-[11px] tracking-wide',
                'border border-dashed transition-colors duration-200',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500',
                'disabled:pointer-events-none disabled:opacity-60',
                sent
                    ? 'border-neutral-500 text-neutral-200 cursor-default'
                    : 'border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200 cursor-pointer',
            ].join(' ')}
        >
            <Heart
                aria-hidden="true"
                className={[
                    'w-3.5 h-3.5 transition-all duration-200',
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
