'use client'

import { useEffect, useRef } from 'react'

/**
 * Canonical page-open reveal.
 *
 * - Uses CSS tokens: --stagger-dur / --stagger-stagger / --stagger-ease
 * - `delay` on TStagger offsets the whole group — use it to sync shell → page.
 *   Shell owns lines 1..2 (delay 0), so page headers should use delay={80}
 *   (= 2 * 40ms) to continue the cascade without overlap.
 * - TStaggerLine `index` is 1-based and now supports any n via inline delay
 *   (1..4 keep class-based delays for backwards compat, 5+ uses inline style).
 */
export function TStagger({
    children,
    className = '',
    delay = 0,
}: {
    children: React.ReactNode
    className?: string
    /** ms to wait before revealing — use to sequence shell → content */
    delay?: number
}) {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const t = window.setTimeout(() => {
            el.classList.remove('is-hiding')
            void el.offsetHeight
            el.classList.add('is-shown')
        }, delay)
        return () => window.clearTimeout(t)
    }, [delay])

    return (
        <div ref={ref} className={`t-stagger ${className}`}>
            {children}
        </div>
    )
}

export function TStaggerLine({
    children,
    index = 1,
    className = '',
}: {
    children: React.ReactNode
    index?: number
    className?: string
}) {
    const mod =
        index === 1
            ? 't-stagger-line--1'
            : index === 2
              ? 't-stagger-line--2'
              : index === 3
                ? 't-stagger-line--3'
                : index === 4
                  ? 't-stagger-line--4'
                  : ''
    // indices 1..4 are handled by CSS classes; 5+ falls back to inline delay
    const style =
        index > 4
            ? ({
                  transitionDelay: `calc(var(--stagger-stagger) * ${index - 1})`,
              } as React.CSSProperties)
            : undefined
    return (
        <span style={style} className={`t-stagger-line ${mod} ${className}`}>
            {children}
        </span>
    )
}
