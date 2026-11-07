'use client'

import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from 'react'
import { createPortal } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Share08Icon,
    Download01Icon,
    Link01Icon,
    Tick01Icon,
    Copy01Icon,
} from '@hugeicons/core-free-icons'
import {
    computeMenuPlacement,
    samePlacement,
    type Placement,
} from '@/lib/shared/popover-placement'
import { getStoryShare, type ShareStorySource } from '@/lib/shared/share-source'
import {
    copyText,
    describeShareOutcome,
    downloadStoryImage,
    shareStoryImage,
} from '@/lib/client/share-delivery'

const MENU_ITEM = [
    'w-full flex items-center gap-2.5 px-2.5 py-3 sm:py-2',
    'text-left font-mono text-xs tracking-wide text-text-main',
    'hover:bg-bg-hover transition-colors touch-manipulation',
    'cursor-pointer',
].join(' ')

const BOX_TRIGGER = [
    'group relative inline-flex items-center gap-1.5',
    'h-8 px-3',
    'font-body text-xs tracking-wide',
    'border border-dashed transition-colors duration-200',
    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50',
    'cursor-pointer select-none touch-manipulation',
    'after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[""]',
    'border-line text-text-dim hover:border-text-dim hover:text-text-main',
]

const QUIET_TRIGGER = [
    'group relative inline-flex items-center gap-1.5',
    'h-11 px-1.5',
    'font-body text-[13px] leading-none',
    'transition-colors duration-200',
    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50',
    'cursor-pointer select-none touch-manipulation',
    'text-text-dim hover:text-text-main',
]

const MENU_ITEM_BUSY =
    MENU_ITEM + ' disabled:opacity-50 disabled:pointer-events-none'

/**
 * `quiet` drops the dashed box for a plain text action (icon and "Share"),
 * for places where the neighbours are ink and text rather than boxes.
 */
export default function ShareStoryButton({
    quiet = false,
    ...props
}: ShareStorySource & { quiet?: boolean }) {
    const [open, setOpen] = useState(false)
    const [busy, setBusy] = useState<null | 'download' | 'share'>(null)
    const [toast, setToast] = useState<string | null>(null)
    const [copiedKey, setCopiedKey] = useState<null | 'text' | 'link'>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
    const focusedRef = useRef(false)
    const [placement, setPlacement] = useState<Placement | null>(null)
    const [mounted, setMounted] = useState(false)
    const menuId = useId()

    useEffect(() => setMounted(true), [])

    const story = getStoryShare(props)
    const {
        kind,
        shareUrl,
        storyUrl,
        filename: shareFilename,
        text: copyPayload,
        preview,
    } = story
    const canShareFile =
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function'

    useEffect(() => {
        if (!open) return
        const onDown = (e: PointerEvent) => {
            const t = e.target as Node
            if (rootRef.current?.contains(t)) return
            if (panelRef.current?.contains(t)) return
            setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            setOpen(false)
            triggerRef.current?.focus()
        }
        document.addEventListener('pointerdown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('pointerdown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    const measure = useCallback(() => {
        const trigger = triggerRef.current
        const panel = panelRef.current
        if (!trigger || !panel) return
        const t = trigger.getBoundingClientRect()
        const m = panel.getBoundingClientRect()
        const next = computeMenuPlacement({
            trigger: {
                top: t.top,
                left: t.left,
                right: t.right,
                bottom: t.bottom,
            },
            menu: { width: m.width, height: m.height },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
            },
        })
        setPlacement((prev) => (samePlacement(prev, next) ? prev : next))
    }, [])

    useEffect(() => {
        if (!toast) return
        const t = setTimeout(() => setToast(null), 2400)
        return () => clearTimeout(t)
    }, [toast])

    useLayoutEffect(() => {
        if (!open) {
            focusedRef.current = false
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
        window.addEventListener('scroll', reanchor, true)
        return () => {
            if (frame) window.cancelAnimationFrame(frame)
            window.removeEventListener('resize', reanchor)
            window.removeEventListener('orientationchange', reanchor)
            window.removeEventListener('scroll', reanchor, true)
        }
    }, [open, measure])

    // Runs after the panel is measured and made visible, since a
    // visibility:hidden element cannot take focus.
    useEffect(() => {
        if (!open || !placement || focusedRef.current) return
        focusedRef.current = true
        itemRefs.current[0]?.focus({ preventScroll: true })
    }, [open, placement])

    const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const items = itemRefs.current.filter((el): el is HTMLButtonElement =>
            Boolean(el)
        )
        if (items.length === 0) return
        const index = items.indexOf(document.activeElement as HTMLButtonElement)
        if (e.key === 'Tab') {
            setOpen(false)
            return
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            items[(index + 1) % items.length].focus()
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            items[(index - 1 + items.length) % items.length].focus()
        } else if (e.key === 'Home') {
            e.preventDefault()
            items[0].focus()
        } else if (e.key === 'End') {
            e.preventDefault()
            items[items.length - 1].focus()
        }
    }

    const showToast = (m: string) => setToast(m)

    const flashCopied = (k: 'text' | 'link') => {
        setCopiedKey(k)
        setTimeout(() => setCopiedKey(null), 1800)
    }

    const onCopyText = async () => {
        const ok = await copyText(copyPayload)
        if (ok) {
            flashCopied('text')
            showToast('Copied to clipboard')
        } else {
            showToast('Copy failed — press Ctrl+C')
            try {
                window.prompt('Copy this text:', copyPayload)
            } catch {}
        }
    }

    const onCopyLink = async () => {
        const ok = await copyText(shareUrl)
        if (ok) {
            flashCopied('link')
            showToast('Link copied')
        } else showToast('Could not copy link')
    }

    const onDownload = async () => {
        if (busy) return
        setBusy('download')
        try {
            const opened = await downloadStoryImage(storyUrl, shareFilename)
            showToast(
                opened === 'downloaded'
                    ? 'Image saved'
                    : 'Opened in new tab — hold to save'
            )
        } finally {
            setBusy(null)
        }
    }

    const onShare = async () => {
        if (busy) return
        setBusy('share')
        try {
            const outcome = await shareStoryImage(story)
            const message = describeShareOutcome(outcome)
            if (message) showToast(message)
        } finally {
            setBusy(null)
        }
    }

    return (
        <div ref={rootRef} className="relative inline-flex">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label={
                    kind === 'quote'
                        ? 'Share quote'
                        : kind === 'song'
                          ? 'Share song'
                          : 'Share post'
                }
                aria-haspopup="menu"
                aria-controls={open ? menuId : undefined}
                className={(quiet ? QUIET_TRIGGER : BOX_TRIGGER).join(' ')}
            >
                <HugeiconsIcon
                    icon={Share08Icon}
                    size={14}
                    className="transition-all duration-200 text-text-dim group-hover:text-text-main"
                />
                Share
            </button>

            {open && mounted
                ? createPortal(
                      <div className="pointer-events-none fixed inset-0 z-[300]">
                          <div
                              ref={panelRef}
                              id={menuId}
                              role="menu"
                              onKeyDown={onPanelKeyDown}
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
                              className={[
                                  'pointer-events-auto absolute overflow-y-auto overscroll-contain',
                                  'w-[232px] max-w-[calc(100vw-16px)]',
                                  'border border-line bg-bg-card',
                                  'shadow-[0_8px_28px_rgba(0,0,0,0.45)]',
                                  'p-1.5',
                              ].join(' ')}
                          >
                              <div className="px-2 pt-1.5 pb-2">
                                  <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-muted">
                                      {kind === 'quote'
                                          ? 'Share this quote'
                                          : kind === 'song'
                                            ? 'Share this song'
                                            : 'Share this post'}
                                  </p>
                                  <p className="mt-1 font-mono text-[11px] leading-[1.4] text-text-dim line-clamp-2 break-words">
                                      {preview}
                                  </p>
                              </div>

                              <div className="h-px bg-line/60 my-1" />

                              <button
                                  ref={(el) => {
                                      itemRefs.current[0] = el
                                  }}
                                  type="button"
                                  role="menuitem"
                                  onClick={onDownload}
                                  disabled={busy !== null}
                                  className={MENU_ITEM_BUSY}
                              >
                                  <HugeiconsIcon
                                      icon={Download01Icon}
                                      size={14}
                                      className="shrink-0 text-text-mid"
                                  />
                                  <span className="flex-1">
                                      {busy === 'download'
                                          ? 'Preparing…'
                                          : 'Download 1080×1920'}
                                  </span>
                              </button>

                              <button
                                  ref={(el) => {
                                      itemRefs.current[1] = el
                                  }}
                                  type="button"
                                  role="menuitem"
                                  onClick={onShare}
                                  disabled={busy !== null}
                                  className={MENU_ITEM_BUSY}
                              >
                                  <HugeiconsIcon
                                      icon={Share08Icon}
                                      size={14}
                                      className="shrink-0 text-text-mid"
                                  />
                                  <span className="flex-1">
                                      {busy === 'share'
                                          ? 'Preparing…'
                                          : canShareFile
                                            ? 'Share…'
                                            : 'Share / Download'}
                                  </span>
                              </button>
                              {!canShareFile ? (
                                  <p className="px-2.5 pb-1.5 -mt-1 font-mono text-[10px] leading-[1.4] text-text-muted">
                                      Your browser can&apos;t share files — will
                                      download instead.
                                  </p>
                              ) : null}

                              <div className="h-px bg-line/60 my-1" />

                              <button
                                  ref={(el) => {
                                      itemRefs.current[2] = el
                                  }}
                                  type="button"
                                  role="menuitem"
                                  onClick={onCopyText}
                                  className={MENU_ITEM}
                              >
                                  <HugeiconsIcon
                                      icon={
                                          copiedKey === 'text'
                                              ? Tick01Icon
                                              : Copy01Icon
                                      }
                                      size={14}
                                      className="shrink-0 text-text-mid"
                                  />
                                  <span className="flex-1">
                                      {copiedKey === 'text'
                                          ? 'Copied!'
                                          : 'Copy text'}
                                  </span>
                              </button>
                              <button
                                  ref={(el) => {
                                      itemRefs.current[3] = el
                                  }}
                                  type="button"
                                  role="menuitem"
                                  onClick={onCopyLink}
                                  className={MENU_ITEM}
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
                                          : 'Copy link'}
                                  </span>
                              </button>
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
        </div>
    )
}
