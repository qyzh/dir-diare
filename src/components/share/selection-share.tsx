'use client'

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react'
import { createPortal } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Link01Icon,
    Image01Icon,
    Share08Icon,
} from '@hugeicons/core-free-icons'
import {
    computeMenuPlacement,
    samePlacement,
    type Placement,
    type TriggerRect,
} from '@/lib/shared/popover-placement'
import {
    SELECTION_SETTLE_MS,
    anchorInView,
    pointerOffset,
    shareableSelection,
} from '@/lib/shared/selection-share'
import { getStoryShare } from '@/lib/shared/share-source'
import {
    copyText,
    describeShareOutcome,
    shareStoryImage,
} from '@/lib/client/share-delivery'

const ARTICLE_SELECTOR = 'article.journal-article-body'

const ACTION = [
    'flex h-11 items-center gap-2 px-3.5 sm:h-9',
    'font-mono text-xs tracking-wide whitespace-nowrap',
    'transition-colors duration-200 touch-manipulation cursor-pointer',
    'hover:text-text-bright focus-visible:outline-none focus-visible:text-text-bright',
    'focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent/50',
    'disabled:pointer-events-none disabled:opacity-50',
].join(' ')

const ACTION_PRIMARY = `${ACTION} text-accent-bright`
const ACTION_SECONDARY = `${ACTION} border-l border-dashed border-line text-text-mid`

interface Selected {
    text: string
    anchor: TriggerRect
}

function sameSelection(a: Selected | null, b: Selected): boolean {
    return (
        !!a &&
        a.text === b.text &&
        a.anchor.top === b.anchor.top &&
        a.anchor.left === b.anchor.left &&
        a.anchor.right === b.anchor.right &&
        a.anchor.bottom === b.anchor.bottom
    )
}

/** The passage selected inside the article, with the line the menu hangs from. */
function readSelection(): Selected | null {
    const container = document.querySelector(ARTICLE_SELECTOR)
    const sel = window.getSelection()
    if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0)
        return null
    const range = sel.getRangeAt(0)
    if (!container.contains(range.commonAncestorContainer)) return null
    const text = shareableSelection(range.toString())
    if (!text) return null
    const rects = range.getClientRects()
    if (!rects.length) return null
    const last = rects[rects.length - 1]
    return {
        text,
        anchor: {
            top: last.top,
            left: last.left,
            right: last.right,
            bottom: last.bottom,
        },
    }
}

function inView(anchor: TriggerRect): boolean {
    return anchorInView(anchor, {
        width: window.innerWidth,
        height: window.innerHeight,
    })
}

export interface SelectionShareProps {
    /** Post slug — used for the source URL and the OG image id label. */
    slug: string
    /** Post title — shown below the quote in the image/link payload. */
    title?: string
    /** Where the Post is served from; the excerpt links back to it. */
    basePath?: string
}

/**
 * A slim bar that follows a passage the reader selects in the article.
 *
 * It waits for the selection to settle before it appears, so it never opens
 * under a pointer that is still dragging, and it never takes focus from the
 * text, so keyboard selection keeps working. Scrolling moves the bar with
 * the passage; the bar goes away only when the passage leaves the screen or
 * the selection is cleared.
 */
export default function SelectionShare({
    slug,
    title = slug,
    basePath = '/w',
}: SelectionShareProps) {
    const [selected, setSelected] = useState<Selected | null>(null)
    const [placement, setPlacement] = useState<Placement | null>(null)
    const [pointerX, setPointerX] = useState(0)
    const [busy, setBusy] = useState<null | 'quote' | 'image'>(null)
    const [toast, setToast] = useState<string | null>(null)
    const [mounted, setMounted] = useState(false)

    const panelRef = useRef<HTMLDivElement>(null)
    const settleRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const frameRef = useRef(0)
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    // A mouse or pen button is down, so the selection may still be changing.
    const pressedRef = useRef(false)
    // The pointer went down on the bar; some browsers clear the selection
    // when a button is pressed, and the bar must survive until the click.
    const inPanelRef = useRef(false)
    const actionGuardRef = useRef(false)

    useEffect(() => setMounted(true), [])

    const open = selected !== null
    const story = getStoryShare({
        kind: 'excerpt',
        slug,
        title,
        text: selected?.text ?? '',
        path: `${basePath}/${slug}`,
    })

    const canShareFile =
        typeof navigator !== 'undefined' &&
        typeof (navigator as { canShare?: unknown }).canShare === 'function'

    /** Closes the bar and drops the selection behind it. */
    const dismiss = useCallback(() => {
        setSelected(null)
        window.getSelection()?.removeAllRanges()
    }, [])

    const showToast = useCallback((message: string) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        setToast(message)
        toastTimerRef.current = setTimeout(() => setToast(null), 2400)
    }, [])

    const measure = useCallback(() => {
        const panel = panelRef.current
        if (!panel || !selected) return
        const m = panel.getBoundingClientRect()
        const next = computeMenuPlacement({
            trigger: selected.anchor,
            menu: { width: m.width, height: m.height },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
            },
        })
        setPlacement((prev) => (samePlacement(prev, next) ? prev : next))
        setPointerX(pointerOffset(selected.anchor.right, next.left, m.width))
    }, [selected])

    const onCopyQuote = async () => {
        if (busy) return
        actionGuardRef.current = true
        setBusy('quote')
        try {
            if (await copyText(story.text)) {
                showToast('Quote copied')
                dismiss()
            } else {
                showToast('Copy failed — press Ctrl+C')
            }
        } finally {
            setBusy(null)
            actionGuardRef.current = false
        }
    }

    const onShareImage = async () => {
        if (busy) return
        actionGuardRef.current = true
        setBusy('image')
        try {
            const message = describeShareOutcome(await shareStoryImage(story))
            if (message) showToast(message)
            dismiss()
        } finally {
            setBusy(null)
            actionGuardRef.current = false
        }
    }

    // Follow the selection: open once it settles, close when it is gone.
    useEffect(() => {
        if (!mounted) return

        const sync = () => {
            if (
                actionGuardRef.current ||
                pressedRef.current ||
                inPanelRef.current
            )
                return
            const next = readSelection()
            if (!next || !inView(next.anchor)) {
                setSelected(null)
                return
            }
            setSelected((prev) => (sameSelection(prev, next) ? prev : next))
        }

        const settle = (delay: number) => {
            if (settleRef.current) clearTimeout(settleRef.current)
            settleRef.current = setTimeout(sync, delay)
        }

        const onSelectionChange = () => {
            const sel = window.getSelection()
            // A cleared selection takes the bar with it right away.
            settle(!sel || sel.isCollapsed ? 0 : SELECTION_SETTLE_MS)
        }

        const onPointerDown = (e: PointerEvent) => {
            if (panelRef.current?.contains(e.target as Node)) {
                inPanelRef.current = true
                return
            }
            if (e.pointerType === 'touch') return
            // A mouse press elsewhere starts a new selection or clears the old
            // one; either way the old bar has nothing left to point at. A
            // touch is left alone: it may be a scroll, and a tap that clears
            // the selection arrives as a selection change.
            pressedRef.current = true
            setSelected(null)
        }

        const onPointerEnd = () => {
            pressedRef.current = false
            inPanelRef.current = false
            settle(60)
        }

        // The anchor is a viewport rect, so scrolling moves it. Follow the
        // passage instead of closing, let go once its line is off screen, and
        // bring the bar back when the passage scrolls into view again.
        const onScroll = () => {
            if (frameRef.current) return
            frameRef.current = requestAnimationFrame(() => {
                frameRef.current = 0
                if (
                    actionGuardRef.current ||
                    pressedRef.current ||
                    inPanelRef.current
                )
                    return
                const next = readSelection()
                setSelected((prev) => {
                    if (!next || !inView(next.anchor)) return null
                    return sameSelection(prev, next) ? prev : next
                })
            })
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') dismiss()
        }

        document.addEventListener('selectionchange', onSelectionChange)
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('pointerup', onPointerEnd)
        document.addEventListener('pointercancel', onPointerEnd)
        document.addEventListener('keydown', onKeyDown)
        window.addEventListener('scroll', onScroll, {
            capture: true,
            passive: true,
        })

        return () => {
            if (settleRef.current) clearTimeout(settleRef.current)
            if (frameRef.current) cancelAnimationFrame(frameRef.current)
            document.removeEventListener('selectionchange', onSelectionChange)
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('pointerup', onPointerEnd)
            document.removeEventListener('pointercancel', onPointerEnd)
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('scroll', onScroll, { capture: true })
        }
    }, [mounted, dismiss])

    useEffect(
        () => () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        },
        []
    )

    // Place the bar next to the passage, and again whenever the passage moves.
    useLayoutEffect(() => {
        if (!open) {
            setPlacement(null)
            return
        }
        measure()
        let frame = 0
        const reanchor = () => {
            if (frame) return
            frame = window.requestAnimationFrame(() => {
                frame = 0
                measure()
            })
        }
        window.addEventListener('resize', reanchor)
        window.addEventListener('orientationchange', reanchor)
        return () => {
            if (frame) window.cancelAnimationFrame(frame)
            window.removeEventListener('resize', reanchor)
            window.removeEventListener('orientationchange', reanchor)
        }
    }, [open, measure])

    // Arrow keys move between the two actions once focus is on the bar.
    const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const step =
            e.key === 'ArrowRight' || e.key === 'ArrowDown'
                ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                  ? -1
                  : 0
        if (!step) return
        const items = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>('button')
        )
        const i = items.indexOf(document.activeElement as HTMLButtonElement)
        if (i === -1) return
        e.preventDefault()
        items[(i + step + items.length) % items.length].focus()
    }

    if (!mounted) return null

    const below = placement?.side !== 'above'

    return (
        <>
            {open
                ? createPortal(
                      <div className="pointer-events-none fixed inset-0 z-[300]">
                          <div
                              ref={panelRef}
                              role="toolbar"
                              aria-label="Share selection"
                              onKeyDown={onPanelKeyDown}
                              className="pointer-events-auto absolute flex max-w-[calc(100vw-16px)] items-stretch border border-line bg-bg-header"
                              style={
                                  placement
                                      ? {
                                            top: placement.top,
                                            left: placement.left,
                                        }
                                      : {
                                            top: 0,
                                            left: 0,
                                            visibility: 'hidden',
                                        }
                              }
                          >
                              {/* The pointer is a rotated square whose two inner edges
                                  are the bar's border; it points at the passage's end. */}
                              <span
                                  aria-hidden="true"
                                  className={[
                                      'absolute h-2 w-2 rotate-45 bg-bg-header',
                                      below
                                          ? '-top-[5px] border-t border-l border-line'
                                          : '-bottom-[5px] border-r border-b border-line',
                                  ].join(' ')}
                                  style={{ left: pointerX - 4 }}
                              />

                              <button
                                  type="button"
                                  onClick={onCopyQuote}
                                  disabled={busy !== null}
                                  className={ACTION_PRIMARY}
                              >
                                  <HugeiconsIcon
                                      icon={Link01Icon}
                                      size={14}
                                      className="shrink-0"
                                  />
                                  {busy === 'quote' ? 'Copying…' : 'Copy quote'}
                              </button>

                              <button
                                  type="button"
                                  onClick={onShareImage}
                                  disabled={busy !== null}
                                  title={
                                      canShareFile
                                          ? 'Share the quote as an image'
                                          : 'Your browser can’t share files, so this saves the image'
                                  }
                                  className={ACTION_SECONDARY}
                              >
                                  <HugeiconsIcon
                                      icon={
                                          busy === 'image'
                                              ? Share08Icon
                                              : Image01Icon
                                      }
                                      size={14}
                                      className="shrink-0"
                                  />
                                  {busy === 'image'
                                      ? 'Preparing…'
                                      : canShareFile
                                        ? 'Share image'
                                        : 'Save image'}
                              </button>
                          </div>
                      </div>,
                      document.body
                  )
                : null}

            {toast
                ? createPortal(
                      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[300] flex justify-center px-4 sm:inset-x-auto sm:top-20 sm:right-6 sm:bottom-auto sm:px-0">
                          <div className="max-w-full border border-line bg-bg-header px-3 py-2 text-center font-mono text-[11px] tracking-wide text-text-main animate-[toast-in_200ms_ease-out]">
                              {toast}
                          </div>
                      </div>,
                      document.body
                  )
                : null}
        </>
    )
}
