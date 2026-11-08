'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Share08Icon,
    Download01Icon,
    Link01Icon,
    Tick01Icon,
    Copy01Icon,
} from '@hugeicons/core-free-icons'
import { nextFocusIndex } from '@/lib/shared/roving-focus'
import { getStoryShare, type ShareStorySource } from '@/lib/shared/share-source'
import { FloatingLayer, placedStyle } from './floating-layer'
import { ShareToast } from './share-toast'
import { useAnchoredPlacement } from './use-anchored-placement'
import { useMounted } from './use-mounted'
import { useShareActions } from './use-share-actions'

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
    const [copiedKey, setCopiedKey] = useState<null | 'text' | 'link'>(null)
    const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
    const focusedRef = useRef(false)
    const mounted = useMounted()
    const menuId = useId()

    const story = getStoryShare(props)
    const { kind, shareUrl, text: copyPayload, preview } = story
    const actions = useShareActions(story)

    const getAnchor = useCallback(() => {
        const t = triggerRef.current?.getBoundingClientRect()
        return t
            ? { top: t.top, left: t.left, right: t.right, bottom: t.bottom }
            : null
    }, [])
    const { placement } = useAnchoredPlacement(open, panelRef, getAnchor, {
        followScroll: true,
    })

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

    useEffect(() => {
        if (!open) focusedRef.current = false
    }, [open])

    // Runs after the panel is measured and made visible, since a
    // visibility:hidden element cannot take focus.
    useEffect(() => {
        if (!open || !placement || focusedRef.current) return
        focusedRef.current = true
        itemRefs.current[0]?.focus({ preventScroll: true })
    }, [open, placement])

    useEffect(
        () => () => {
            if (copiedTimer.current) clearTimeout(copiedTimer.current)
        },
        []
    )

    const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const items = itemRefs.current.filter((el): el is HTMLButtonElement =>
            Boolean(el)
        )
        if (items.length === 0) return
        if (e.key === 'Tab') {
            setOpen(false)
            return
        }
        const index = items.indexOf(document.activeElement as HTMLButtonElement)
        const next = nextFocusIndex(e.key, index, items.length, 'menu')
        if (next === null) return
        e.preventDefault()
        items[next].focus()
    }

    const flashCopied = (k: 'text' | 'link') => {
        if (copiedTimer.current) clearTimeout(copiedTimer.current)
        setCopiedKey(k)
        copiedTimer.current = setTimeout(() => setCopiedKey(null), 1800)
    }

    const onCopyText = async () => {
        const copied = await actions.copy(copyPayload, {
            copied: 'Copied to clipboard',
            failed: 'Copy failed — press Ctrl+C',
        })
        if (copied) {
            flashCopied('text')
            return
        }
        try {
            window.prompt('Copy this text:', copyPayload)
        } catch {}
    }

    const onCopyLink = async () => {
        const copied = await actions.copy(shareUrl, {
            copied: 'Link copied',
            failed: 'Could not copy link',
        })
        if (copied) flashCopied('link')
    }

    const onDownload = () => void actions.download()
    const onShare = () => void actions.shareImage()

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

            {open && mounted ? (
                <FloatingLayer>
                    <div
                        ref={panelRef}
                        id={menuId}
                        role="menu"
                        onKeyDown={onPanelKeyDown}
                        style={placedStyle(placement, {
                            limitHeight: true,
                        })}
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
                            disabled={actions.busy !== null}
                            className={MENU_ITEM_BUSY}
                        >
                            <HugeiconsIcon
                                icon={Download01Icon}
                                size={14}
                                className="shrink-0 text-text-mid"
                            />
                            <span className="flex-1">
                                {actions.busy === 'download'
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
                            disabled={actions.busy !== null}
                            className={MENU_ITEM_BUSY}
                        >
                            <HugeiconsIcon
                                icon={Share08Icon}
                                size={14}
                                className="shrink-0 text-text-mid"
                            />
                            <span className="flex-1">
                                {actions.busy === 'image'
                                    ? 'Preparing…'
                                    : actions.canShareFile
                                      ? 'Share…'
                                      : 'Share / Download'}
                            </span>
                        </button>
                        {!actions.canShareFile ? (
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
                                {copiedKey === 'text' ? 'Copied!' : 'Copy text'}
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
                                {copiedKey === 'link' ? 'Copied!' : 'Copy link'}
                            </span>
                        </button>
                    </div>
                </FloatingLayer>
            ) : null}

            {mounted ? (
                <ShareToast message={actions.toast} surface="hover" />
            ) : null}
        </div>
    )
}
