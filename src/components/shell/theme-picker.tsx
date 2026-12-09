'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useTheme } from '@wrksz/themes/client'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ArrowLeft01Icon,
    ArrowRight01Icon,
    Cancel01Icon,
} from '@hugeicons/core-free-icons'
import { swapTheme, type SwapOrigin } from '@/lib/client/theme-swap'
import { ringOffset, wrapIndex } from '@/lib/shared/carousel'
import { DEFAULT_THEME, isThemeId, THEMES } from '@/lib/shared/themes'
import { ThemePreview } from './theme-preview'

const SWIPE_PX = 40

/**
 * The header's theme button and the picker it opens: the page dims and the
 * themes stand in a ring of preview cards. Arrows (buttons, keys or a swipe)
 * turn the ring; choosing the centre card applies its theme.
 */
export default function ThemePicker() {
    const { theme, setTheme } = useTheme<string>()
    const current = isThemeId(theme) ? theme : DEFAULT_THEME
    const [open, setOpen] = useState(false)
    const trigger = useRef<HTMLButtonElement>(null)

    const close = useCallback(() => {
        setOpen(false)
        trigger.current?.focus()
    }, [])

    return (
        <>
            <button
                ref={trigger}
                type="button"
                aria-label="Choose a theme"
                aria-haspopup="dialog"
                aria-expanded={open}
                title="Theme"
                onClick={() => setOpen(true)}
                className="hit-area inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line/60 bg-transparent transition-colors duration-200 hover:border-line hover:bg-bg-card focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-header"
            >
                {/* Split swatch of the theme in use: page and accent. */}
                <span
                    aria-hidden
                    className="block h-3.5 w-3.5 border border-line-strong"
                    style={{
                        background:
                            'linear-gradient(135deg, var(--color-bg) 50%, var(--color-accent) 50%)',
                    }}
                />
            </button>
            {open && (
                <ThemeRing
                    current={current}
                    onChoose={(id, origin) => {
                        // The picker closes and the page switches in one
                        // update, so the reveal plays from the chosen card
                        // over the old page and its dimmed picker.
                        void swapTheme(() => {
                            flushSync(() => setOpen(false))
                            document.documentElement.setAttribute(
                                'data-theme',
                                id
                            )
                            setTheme(id)
                        }, origin).then(() => trigger.current?.focus())
                    }}
                    onClose={close}
                />
            )}
        </>
    )
}

function ThemeRing({
    current,
    onChoose,
    onClose,
}: {
    current: string
    onChoose: (id: string, origin: SwapOrigin) => void
    onClose: () => void
}) {
    const count = THEMES.length
    const [active, setActive] = useState(() =>
        Math.max(
            0,
            THEMES.findIndex((t) => t.id === current)
        )
    )
    const dialog = useRef<HTMLDivElement>(null)
    const centre = useRef<HTMLButtonElement>(null)
    const swipeFrom = useRef<number | null>(null)
    const swiped = useRef(false)
    const step = useCallback(
        (by: number) => setActive((i) => wrapIndex(i + by, count)),
        [count]
    )
    const shown = THEMES[active]

    // Lock the page behind, start on the centre card.
    useEffect(() => {
        const overflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        centre.current?.focus({ preventScroll: true })
        return () => {
            document.body.style.overflow = overflow
        }
    }, [])

    // When the ring turns under a focused card, focus follows the centre so
    // Enter always means "use this one".
    useEffect(() => {
        if (document.activeElement?.classList.contains('theme-ring-card'))
            centre.current?.focus({ preventScroll: true })
    }, [active])

    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                step(-1)
            } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                step(1)
            } else if (e.key === 'Tab') {
                // Keep focus inside the picker.
                const items = dialog.current?.querySelectorAll<HTMLElement>(
                    'button:not([tabindex="-1"])'
                )
                if (!items?.length) return
                const first = items[0]
                const last = items[items.length - 1]
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [onClose, step])

    return createPortal(
        <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Choose a theme"
            className="theme-ring fixed inset-0 z-[400] flex flex-col items-center justify-center overflow-hidden bg-black/80 backdrop-blur-[2px]"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose()
            }}
            onPointerDown={(e) => {
                swipeFrom.current = e.clientX
            }}
            onPointerUp={(e) => {
                const from = swipeFrom.current
                swipeFrom.current = null
                if (from === null || e.pointerType === 'mouse') return
                const dx = e.clientX - from
                if (Math.abs(dx) < SWIPE_PX) return
                // The tap that ends a swipe must not also choose a card.
                swiped.current = true
                step(dx < 0 ? 1 : -1)
            }}
        >
            <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="theme-ring-chrome absolute right-4 top-4 sm:right-6 sm:top-6"
            >
                <HugeiconsIcon icon={Cancel01Icon} size={18} />
            </button>

            <div
                className="theme-ring-stage relative w-full"
                onClick={(e) => {
                    if (e.target === e.currentTarget) onClose()
                }}
            >
                {THEMES.map((t, i) => {
                    const offset = ringOffset(i, active, count)
                    const isCentre = offset === 0
                    return (
                        <button
                            key={t.id}
                            ref={isCentre ? centre : undefined}
                            type="button"
                            tabIndex={isCentre ? 0 : -1}
                            aria-label={
                                isCentre
                                    ? `Use ${t.id}${t.id === current ? ' (in use)' : ''}`
                                    : `Show ${t.id}`
                            }
                            onClick={(e) => {
                                if (swiped.current) {
                                    swiped.current = false
                                    return
                                }
                                if (!isCentre) return step(offset)
                                const box =
                                    e.currentTarget.getBoundingClientRect()
                                onChoose(t.id, {
                                    x: box.left + box.width / 2,
                                    y: box.top + box.height / 2,
                                })
                            }}
                            className="theme-ring-card"
                            data-centre={isCentre || undefined}
                            data-far={Math.abs(offset) > 1 || undefined}
                            style={{
                                ['--offset' as string]: offset,
                                ['--distance' as string]: Math.abs(offset),
                                zIndex: 10 - Math.abs(offset),
                            }}
                        >
                            <ThemePreview theme={t.id} />
                            <span aria-hidden className="theme-ring-shade" />
                        </button>
                    )
                })}
            </div>

            <div className="mt-6 text-center sm:mt-8" aria-live="polite">
                <div className="font-serif text-xl text-white sm:text-2xl">
                    {shown.id}
                </div>
                <div className="mt-1 text-xs text-white/60">
                    {shown.note}
                    {shown.id === current ? ' · in use' : ''}
                </div>
            </div>

            <button
                type="button"
                aria-label="Previous theme"
                onClick={() => step(-1)}
                className="theme-ring-chrome absolute left-3 top-1/2 -translate-y-1/2 sm:left-5"
            >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
            </button>
            <button
                type="button"
                aria-label="Next theme"
                onClick={() => step(1)}
                className="theme-ring-chrome absolute right-3 top-1/2 -translate-y-1/2 sm:right-5"
            >
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} />
            </button>

            <p className="absolute bottom-5 hidden text-xs text-white/45 sm:block">
                ← → browse · enter to use · esc to close
            </p>
        </div>,
        document.body
    )
}
