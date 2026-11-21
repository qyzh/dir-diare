'use client'

import { useCallback, useEffect, useRef } from 'react'

const ROW = 55
const CHAR = 11
const TYPE_MAX = 320
const TYPE_STEPS_MAX = 30
const CLOSE_ROW = 25
const CARET_TAIL = 700
const REDUCED_FADE = 120

export interface PrintTimings {
    rows: number
    openDuration: number
    closeDuration: number
    caretDuration: number
    rowDelays: number[]
    typeDurations: number[]
    typeSteps: number[]
}

/** Every duration of the terminal print, from the character count of each row. */
export function printTimings(rowChars: number[]): PrintTimings {
    const rows = rowChars.length
    return {
        rows,
        openDuration: rows * ROW,
        closeDuration: rows * CLOSE_ROW,
        caretDuration: rows * ROW + CARET_TAIL,
        rowDelays: rowChars.map((_, i) => i * ROW),
        typeDurations: rowChars.map((chars) =>
            Math.max(1, Math.min(chars * CHAR, TYPE_MAX))
        ),
        typeSteps: rowChars.map((chars) =>
            Math.max(1, Math.min(chars, TYPE_STEPS_MAX))
        ),
    }
}

type Want = 'open' | 'closed'

/**
 * Terminal-print motion for the post contents <details>: rows print one line at
 * a time, each title types out, a caret blinks at the bottom, and closing erases
 * the lines bottom-up. State lives in refs and the data-want attribute, never in
 * React state, because the TOC re-renders on every scroll update.
 */
export function useTocPrint() {
    const detailsRef = useRef<HTMLDetailsElement>(null)
    const navRef = useRef<HTMLElement>(null)
    const animsRef = useRef<Animation[]>([])
    // The caret blinks past the last row, so it stays out of the interrupt
    // decision and out of settle: it finishes (or is cancelled) on its own.
    const caretAnimRef = useRef<Animation | null>(null)
    const genRef = useRef(0)

    const settle = useCallback(() => {
        const my = ++genRef.current
        const anims = animsRef.current
        Promise.all(anims.map((a) => a.finished))
            .then(() => {
                if (my !== genRef.current) return
                const details = detailsRef.current
                const nav = navRef.current
                if (details && details.dataset.want !== 'open') {
                    details.open = false
                }
                anims.forEach((a) => a.cancel())
                animsRef.current = []
                if (nav) nav.style.overflow = ''
            })
            .catch(() => {})
    }, [])

    const toggle = useCallback(
        (want: Want) => {
            const details = detailsRef.current
            const nav = navRef.current
            if (!details || !nav) return
            const current = details.dataset.want === 'open' ? 'open' : 'closed'
            if (want === current) return
            details.dataset.want = want
            if (want === 'closed') {
                caretAnimRef.current?.cancel()
                caretAnimRef.current = null
            }

            if (animsRef.current.some((a) => a.playState === 'running')) {
                animsRef.current.forEach((a) => a.reverse())
                settle()
                return
            }

            animsRef.current.forEach((a) => a.cancel())
            if (want === 'open') details.open = true
            const height = nav.scrollHeight
            nav.style.overflow = 'hidden'

            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                animsRef.current = [
                    nav.animate(
                        want === 'open'
                            ? [{ opacity: 0 }, { opacity: 1 }]
                            : [{ opacity: 1 }, { opacity: 0 }],
                        {
                            duration: REDUCED_FADE,
                            easing: 'ease-out',
                            fill: 'both',
                        }
                    ),
                ]
                settle()
                return
            }

            const items = Array.from(
                nav.querySelectorAll<HTMLElement>('.toc-rail-item')
            )
            const links = items.map(
                (li) => li.querySelector('.toc-rail-link') as HTMLElement
            )
            const t = printTimings(
                links.map((link) => link.textContent?.length ?? 0)
            )

            if (want === 'open') {
                const anims: Animation[] = [
                    nav.animate(
                        [{ height: '0px' }, { height: height + 'px' }],
                        {
                            duration: t.openDuration,
                            easing: `steps(${t.rows}, jump-start)`,
                            fill: 'both',
                        }
                    ),
                ]
                items.forEach((li, i) => {
                    anims.push(
                        li.animate(
                            [
                                { transform: 'translateY(-50%) scale(0)' },
                                { transform: 'translateY(-50%) scale(1)' },
                            ],
                            {
                                pseudoElement: '::after',
                                duration: 1,
                                delay: t.rowDelays[i],
                                easing: 'steps(1, jump-start)',
                                fill: 'both',
                            }
                        ),
                        links[i].animate(
                            [
                                { clipPath: 'inset(0 100% 0 0)' },
                                { clipPath: 'inset(0 0 0 0)' },
                            ],
                            {
                                duration: t.typeDurations[i],
                                delay: t.rowDelays[i],
                                easing: `steps(${t.typeSteps[i]}, jump-start)`,
                                fill: 'both',
                            }
                        )
                    )
                })
                const caret = nav.querySelector<HTMLElement>('.toc-rail-caret')
                caretAnimRef.current?.cancel()
                caretAnimRef.current = null
                if (caret) {
                    caretAnimRef.current = caret.animate(
                        [
                            { opacity: 1 },
                            { opacity: 1, offset: 0.28 },
                            { opacity: 0, offset: 0.29 },
                            { opacity: 0, offset: 0.55 },
                            { opacity: 1, offset: 0.56 },
                            { opacity: 1, offset: 0.84 },
                            { opacity: 0, offset: 0.85 },
                            { opacity: 0 },
                        ],
                        {
                            duration: t.caretDuration,
                            easing: 'linear',
                            fill: 'none',
                        }
                    )
                }
                animsRef.current = anims
            } else {
                const marginTop = getComputedStyle(nav).marginTop
                animsRef.current = [
                    nav.animate(
                        [
                            { height: height + 'px', marginTop },
                            { height: '0px', marginTop, offset: 0.999 },
                            { height: '0px', marginTop: '0px' },
                        ],
                        {
                            duration: t.closeDuration,
                            easing: `steps(${t.rows}, jump-end)`,
                            fill: 'both',
                        }
                    ),
                ]
            }
            settle()
        },
        [settle]
    )

    const onSummaryClick = useCallback(
        (e: { preventDefault: () => void }) => {
            e.preventDefault()
            toggle(
                detailsRef.current?.dataset.want === 'open' ? 'closed' : 'open'
            )
        },
        [toggle]
    )

    // Find-in-page and similar can open or close the details natively.
    const onToggle = useCallback(() => {
        const details = detailsRef.current
        if (!details) return
        if (animsRef.current.some((a) => a.playState === 'running')) return
        const want = details.open ? 'open' : 'closed'
        if (details.dataset.want !== want) details.dataset.want = want
    }, [])

    useEffect(
        () => () => {
            genRef.current++
            animsRef.current.forEach((a) => a.cancel())
            animsRef.current = []
            caretAnimRef.current?.cancel()
            caretAnimRef.current = null
        },
        []
    )

    return { detailsRef, navRef, onSummaryClick, onToggle }
}
