'use client'

import { useEffect, useRef, useState } from 'react'

export function TTilt({
    children,
    className = '',
}: {
    children: React.ReactNode
    className?: string
}) {
    const wrapRef = useRef<HTMLDivElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const [hover, setHover] = useState(false)

    useEffect(() => {
        const wrap = wrapRef.current
        const card = cardRef.current
        if (!wrap || !card) return

        let ticking = false

        const onMove = (e: PointerEvent) => {
            if (ticking) return
            ticking = true
            requestAnimationFrame(() => {
                ticking = false
                const rect = wrap.getBoundingClientRect()
                const x = (e.clientX - rect.left) / rect.width
                const y = (e.clientY - rect.top) / rect.height
                const rx = (0.5 - y) * 10
                const ry = (x - 0.5) * 10
                const gx = `${x * 100}%`
                const gy = `${y * 100}%`
                card.style.setProperty('--tilt-rx', `${rx}deg`)
                card.style.setProperty('--tilt-ry', `${ry}deg`)
                card.style.setProperty('--tilt-gx', gx)
                card.style.setProperty('--tilt-gy', gy)
            })
        }

        const onEnter = () => {
            setHover(true)
            card.classList.add('is-tilting')
            wrap.classList.add('is-hover')
        }
        const onLeave = () => {
            setHover(false)
            card.classList.remove('is-tilting')
            wrap.classList.remove('is-hover')
            card.style.setProperty('--tilt-rx', '0deg')
            card.style.setProperty('--tilt-ry', '0deg')
        }

        wrap.addEventListener('pointermove', onMove)
        wrap.addEventListener('pointerenter', onEnter)
        wrap.addEventListener('pointerleave', onLeave)
        return () => {
            wrap.removeEventListener('pointermove', onMove)
            wrap.removeEventListener('pointerenter', onEnter)
            wrap.removeEventListener('pointerleave', onLeave)
        }
    }, [])

    return (
        <div ref={wrapRef} className={`t-tilt ${className}`}>
            <div ref={cardRef} className="t-tilt-card">
                {children}
                <span className="t-tilt-glare" aria-hidden />
            </div>
        </div>
    )
}
