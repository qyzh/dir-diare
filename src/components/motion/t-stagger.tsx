'use client'

import { useEffect, useRef } from 'react'

/**
 * Canonical page-open reveal.
 *
 * - Uses CSS tokens: --stagger-dur / --stagger-stagger / --stagger-ease
 * - `delay` on TStagger offsets the whole group — use it to sync shell → page.
 *   Shell owns lines 1..2 (delay 0), so page headers should use delay={80}
 *   (= 2 * 40ms) to continue the cascade without overlap.
 * - Default (`revealOnView=false`) runs via pure CSS `@keyframes`, so initial
 *   SSR HTML stays visible at `opacity: 1` without waiting on JS hydration.
 * - `revealOnView=true` defers below-fold content until scrolled into view.
 */
export function TStagger({
    children,
    className = '',
    delay = 0,
    revealOnView = false,
}: {
    children: React.ReactNode
    className?: string
    /** ms to wait before revealing — use to sequence shell → content */
    delay?: number
    /**
     * wait until scrolled into view before starting the delay timer.
     * use for below-fold content (e.g. footer) whose timer would
     * otherwise fire before the user ever sees it.
     */
    revealOnView?: boolean
}) {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!revealOnView) return
        const el = ref.current
        if (!el) return
        let t: number | undefined
        const show = () => {
            t = window.setTimeout(() => {
                el.classList.remove('is-hiding')
                void el.offsetHeight
                el.classList.add('is-shown')
            }, delay)
        }
        if (typeof IntersectionObserver === 'undefined') {
            show()
            return () => window.clearTimeout(t)
        }
        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    io.disconnect()
                    show()
                }
            },
            // half visible = the user is actually looking at it;
            // a low threshold fires while only a sliver peeks in and the
            // reveal finishes before anyone sees it
            { threshold: 0.5 }
        )
        io.observe(el)
        return () => {
            io.disconnect()
            if (t !== undefined) window.clearTimeout(t)
        }
    }, [delay, revealOnView])

    return (
        <div
            ref={ref}
            style={
                { '--stagger-base-delay': `${delay}ms` } as React.CSSProperties
            }
            className={`t-stagger ${revealOnView ? 't-stagger--on-view' : 't-stagger--auto'} ${className}`}
        >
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
    const style = {
        '--stagger-index': index - 1,
        ...(index > 4
            ? {
                  transitionDelay: `calc(var(--stagger-stagger) * ${index - 1})`,
              }
            : {}),
    } as React.CSSProperties
    return (
        <span style={style} className={`t-stagger-line ${mod} ${className}`}>
            {children}
        </span>
    )
}
