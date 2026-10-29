'use client'

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    useLayoutEffect,
} from 'react'
import { createPortal } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Link01Icon,
    Image01Icon,
    Share08Icon,
    Tick01Icon,
} from '@hugeicons/core-free-icons'
import {
    computeMenuPlacement,
    samePlacement,
    type Placement,
    type TriggerRect,
} from '@/lib/popover-placement'
import {
    copyText,
    describeShareOutcome,
    getStoryShare,
    shareStoryImage,
} from '@/lib/share-utils'

const ARTICLE_SELECTOR = 'article.journal-article-body'
const MIN_LENGTH = 35
const MAX_LENGTH = 1200

const ITEM = [
    'w-full flex items-center gap-2.5 px-2.5 py-3 sm:py-2',
    'text-left font-mono text-xs tracking-wide text-text-main',
    'hover:bg-bg-hover transition-colors touch-manipulation',
    'cursor-pointer',
].join(' ')

const ITEM_BUSY = ITEM + ' disabled:opacity-50 disabled:pointer-events-none'

function sameAnchor(a: TriggerRect | null, b: TriggerRect): boolean {
    if (!a) return false
    return (
        a.top === b.top &&
        a.left === b.left &&
        a.right === b.right &&
        a.bottom === b.bottom
    )
}

function isAnchorInArticle(
    node: Node | null,
    container: HTMLElement | null
): boolean {
    return Boolean(container && node && container.contains(node))
}

export interface SelectionShareProps {
    /** Post slug — used for the source URL and the OG image id label. */
    slug: string
    /** Post title — shown below the quote in the image/link payload. */
    title?: string
    /** Where the Post is served from; the excerpt links back to it. */
    basePath?: string
}

export default function SelectionShare({
    slug,
    title = slug,
    basePath = '/w',
}: SelectionShareProps) {
    const [open, setOpen] = useState(false)
    const [text, setText] = useState('')
    const [anchor, setAnchor] = useState<TriggerRect | null>(null)
    const [placement, setPlacement] = useState<Placement | null>(null)
    const [busy, setBusy] = useState<null | 'link' | 'share'>(null)
    const [toast, setToast] = useState<string | null>(null)
    const [copiedKey, setCopiedKey] = useState<null | 'link'>(null)
    const [mounted, setMounted] = useState(false)

    const panelRef = useRef<HTMLDivElement>(null)
    const containerRef = useRef<HTMLElement | null>(null)
    const lastTextRef = useRef<string>('')
    const lastAnchorRef = useRef<TriggerRect | null>(null)
    const rafRef = useRef<number>(0)
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const actionGuardRef = useRef(false)

    useEffect(() => setMounted(true), [])

    // Locate the article scope once mounted. Re-queried cheaply on each
    // selection so a re-render of the article doesn't lose the handle.
    useEffect(() => {
        if (typeof document !== 'undefined') {
            containerRef.current = document.querySelector(ARTICLE_SELECTOR)
        }
    }, [])

    const story = getStoryShare({
        kind: 'excerpt',
        slug,
        title,
        text,
        path: `${basePath}/${slug}`,
    })

    const canShareFile =
        typeof navigator !== 'undefined' &&
        typeof (navigator as { canShare?: unknown }).canShare === 'function'

    const clearSelection = useCallback(() => {
        const sel = window.getSelection()
        if (sel) sel.removeAllRanges()
    }, [])

    const close = useCallback(() => {
        setOpen(false)
        setText('')
        setAnchor(null)
        setPlacement(null)
        lastTextRef.current = ''
        lastAnchorRef.current = null
    }, [])

    const dismiss = useCallback(() => {
        close()
        clearSelection()
    }, [close, clearSelection])

    const flashCopied = (k: 'link') => {
        setCopiedKey(k)
        setTimeout(() => setCopiedKey(null), 1800)
    }

    const showToast = (m: string) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        setToast(m)
        toastTimerRef.current = setTimeout(() => setToast(null), 2400)
    }

    const measure = useCallback(() => {
        const panel = panelRef.current
        if (!panel || !anchor) return
        const m = panel.getBoundingClientRect()
        const next = computeMenuPlacement({
            trigger: anchor,
            menu: { width: m.width, height: m.height },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
            },
        })
        setPlacement((prev) => (samePlacement(prev, next) ? prev : next))
    }, [anchor])

    const onCopyLink = async () => {
        if (busy) return
        actionGuardRef.current = true
        setBusy('link')
        try {
            const ok = await copyText(story.text)
            if (ok) {
                flashCopied('link')
                showToast('Copied to clipboard')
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
        setBusy('share')
        try {
            const message = describeShareOutcome(await shareStoryImage(story))
            if (message) showToast(message)
            dismiss()
        } finally {
            setBusy(null)
            actionGuardRef.current = false
        }
    }

    const updateFromSelection = useCallback(() => {
        if (typeof document === 'undefined') return
        if (actionGuardRef.current) return
        const container =
            containerRef.current ??
            (containerRef.current = document.querySelector(ARTICLE_SELECTOR))
        const sel = window.getSelection()
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
            if (open) close()
            return
        }
        const range = sel.getRangeAt(0)
        const selectionText = range.toString()
        if (
            !selectionText ||
            selectionText.length < MIN_LENGTH ||
            selectionText.length > MAX_LENGTH
        ) {
            if (open) close()
            return
        }
        const common = range.commonAncestorContainer
        if (!isAnchorInArticle(common, container)) {
            if (open) close()
            return
        }
        const rects = range.getClientRects()
        if (!rects.length) {
            if (open) close()
            return
        }
        const r = rects[rects.length - 1]
        const anchorRect: TriggerRect = {
            top: r.top,
            left: r.left,
            right: r.right,
            bottom: r.bottom,
        }
        if (
            open &&
            lastTextRef.current === selectionText &&
            sameAnchor(lastAnchorRef.current, anchorRect)
        ) {
            return
        }
        lastTextRef.current = selectionText
        lastAnchorRef.current = anchorRect
        setText(selectionText)
        setAnchor(anchorRect)
        setOpen(true)
    }, [open, close])

    // Selection + pointer listeners.
    useEffect(() => {
        if (!mounted) return
        let running = false
        const run = () => {
            running = true
            updateFromSelection()
            running = false
        }
        const debounced = () => {
            if (running) return
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
            rafRef.current = requestAnimationFrame(() => {
                run()
            })
        }
        document.addEventListener('selectionchange', debounced)
        document.addEventListener('pointerup', debounced)
        document.addEventListener('touchend', debounced)

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') dismiss()
        }
        const onScroll = () => dismiss()
        const onDown = (e: PointerEvent) => {
            const t = e.target as Node
            if (panelRef.current?.contains(t)) return
            dismiss()
        }
        document.addEventListener('keydown', onKey)
        window.addEventListener('scroll', onScroll, true)
        document.addEventListener('pointerdown', onDown)

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
            document.removeEventListener('selectionchange', debounced)
            document.removeEventListener('pointerup', debounced)
            document.removeEventListener('touchend', debounced)
            document.removeEventListener('keydown', onKey)
            window.removeEventListener('scroll', onScroll, true)
            document.removeEventListener('pointerdown', onDown)
        }
    }, [mounted, updateFromSelection, dismiss])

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

    // Focus trap for the two menu items (arrow keys).
    useEffect(() => {
        if (!open || !placement) return
        const items = [
            panelRef.current?.querySelector<HTMLButtonElement>(
                '[data-ss-item="link"]'
            ),
            panelRef.current?.querySelector<HTMLButtonElement>(
                '[data-ss-item="image"]'
            ),
        ].filter(Boolean) as HTMLButtonElement[]
        if (!items.length) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
            const i = items.indexOf(document.activeElement as HTMLButtonElement)
            if (i === -1) return
            const next =
                e.key === 'ArrowDown'
                    ? (i + 1) % items.length
                    : (i - 1 + items.length) % items.length
            items[next].focus()
        }
        document.addEventListener('keydown', onKey)
        items[0]?.focus({ preventScroll: true })
        return () => {
            document.removeEventListener('keydown', onKey)
        }
    }, [open, placement])

    if (!mounted) return null

    return (
        <>
            {open && mounted
                ? createPortal(
                      <div className="pointer-events-none fixed inset-0 z-[300]">
                          <div
                              ref={panelRef}
                              role="dialog"
                              aria-modal="false"
                              aria-label="Share selection"
                              className={[
                                  'pointer-events-auto absolute overflow-y-auto overscroll-contain',
                                  'w-[232px] max-w-[calc(100vw-16px)]',
                                  'border border-line bg-bg-card',
                                  'shadow-[0_8px_28px_rgba(0,0,0,0.45)]',
                                  'p-1.5',
                              ].join(' ')}
                              style={
                                  placement
                                      ? {
                                            top: placement.top,
                                            left: placement.left,
                                            maxHeight: placement.maxHeight,
                                        }
                                      : {
                                            top: 0,
                                            left: 0,
                                            visibility: 'hidden',
                                        }
                              }
                          >
                              <div className="px-2 pt-1.5 pb-2">
                                  <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-muted">
                                      Share selection
                                  </p>
                                  <p className="mt-1 font-mono text-[11px] leading-[1.4] text-text-dim line-clamp-2 break-words">
                                      {story.preview}
                                  </p>
                              </div>

                              <div className="h-px bg-line/60 my-1" />

                              <button
                                  data-ss-item="link"
                                  type="button"
                                  onClick={onCopyLink}
                                  disabled={busy !== null}
                                  className={ITEM_BUSY}
                              >
                                  <HugeiconsIcon
                                      icon={
                                          copiedKey === 'link'
                                              ? Tick01Icon
                                              : Link01Icon
                                      }
                                      size={14}
                                      className="shrink-0 text-text-mid"
                                  />
                                  <span className="flex-1">
                                      {copiedKey === 'link'
                                          ? 'Copied!'
                                          : busy === 'link'
                                            ? 'Copying…'
                                            : 'Copy link'}
                                  </span>
                              </button>

                              <button
                                  data-ss-item="image"
                                  type="button"
                                  onClick={onShareImage}
                                  disabled={busy !== null}
                                  className={ITEM_BUSY}
                              >
                                  <HugeiconsIcon
                                      icon={
                                          busy === 'share'
                                              ? Share08Icon
                                              : Image01Icon
                                      }
                                      size={14}
                                      className="shrink-0 text-text-mid"
                                  />
                                  <span className="flex-1">
                                      {busy === 'share'
                                          ? 'Preparing…'
                                          : 'Share as image'}
                                  </span>
                              </button>

                              {!canShareFile ? (
                                  <p className="px-2.5 pb-1.5 -mt-1 font-mono text-[10px] leading-[1.4] text-text-muted">
                                      Your browser can&apos;t share files — will
                                      download instead.
                                  </p>
                              ) : null}
                          </div>
                      </div>,
                      document.body
                  )
                : null}

            {mounted && toast
                ? createPortal(
                      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[300] flex justify-center px-4 sm:inset-x-auto sm:top-20 sm:right-6 sm:bottom-auto sm:px-0">
                          <div className="max-w-full border border-line bg-bg-hover px-3 py-2 text-center font-mono text-[11px] tracking-wide text-text-main animate-[toast-in_200ms_ease-out]">
                              {toast}
                          </div>
                      </div>,
                      document.body
                  )
                : null}
        </>
    )
}
