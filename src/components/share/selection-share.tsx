'use client'

import { useCallback, useRef } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Link01Icon,
    Image01Icon,
    Share08Icon,
} from '@hugeicons/core-free-icons'
import { nextFocusIndex } from '@/lib/shared/roving-focus'
import { pointerOffset } from '@/lib/shared/selection-share'
import { getStoryShare } from '@/lib/shared/share-source'
import { FloatingLayer, placedStyle } from './floating-layer'
import { ShareToast } from './share-toast'
import { useAnchoredPlacement } from './use-anchored-placement'
import { useMounted } from './use-mounted'
import { useSelectionAnchor } from './use-selection-anchor'
import { useShareActions } from './use-share-actions'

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
    const panelRef = useRef<HTMLDivElement>(null)
    const mounted = useMounted()
    const { selected, dismiss, hold } = useSelectionAnchor(
        ARTICLE_SELECTOR,
        panelRef,
        mounted
    )
    const open = selected !== null
    const story = getStoryShare({
        kind: 'excerpt',
        slug,
        title,
        text: selected?.text ?? '',
        path: `${basePath}/${slug}`,
    })
    const actions = useShareActions(story)
    const getAnchor = useCallback(() => selected?.anchor ?? null, [selected])
    const { placement, panelWidth } = useAnchoredPlacement(
        open,
        panelRef,
        getAnchor
    )
    const pointerX =
        selected && placement
            ? pointerOffset(selected.anchor.right, placement.left, panelWidth)
            : 0

    const onCopyQuote = () =>
        hold(async () => {
            await actions.runBusy('copy', async () => {
                const copied = await actions.copy(story.text, {
                    copied: 'Quote copied',
                    failed: 'Copy failed — press Ctrl+C',
                })
                if (copied) dismiss()
            })
        })

    const onShareImage = () =>
        hold(async () => {
            if (await actions.shareImage()) dismiss()
        })

    // Arrow keys move between the two actions once focus is on the bar.
    const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const items = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>('button')
        )
        const i = items.indexOf(document.activeElement as HTMLButtonElement)
        const next = nextFocusIndex(e.key, i, items.length, 'toolbar')
        if (next === null) return
        e.preventDefault()
        items[next].focus()
    }

    if (!mounted) return null

    const below = placement?.side !== 'above'

    return (
        <>
            {open ? (
                <FloatingLayer>
                    <div
                        ref={panelRef}
                        role="toolbar"
                        aria-label="Share selection"
                        onKeyDown={onPanelKeyDown}
                        className="pointer-events-auto absolute flex max-w-[calc(100vw-16px)] items-stretch border border-line bg-bg-header"
                        style={placedStyle(placement)}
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
                            disabled={actions.busy !== null}
                            className={ACTION_PRIMARY}
                        >
                            <HugeiconsIcon
                                icon={Link01Icon}
                                size={14}
                                className="shrink-0"
                            />
                            {actions.busy === 'copy'
                                ? 'Copying…'
                                : 'Copy quote'}
                        </button>

                        <button
                            type="button"
                            onClick={onShareImage}
                            disabled={actions.busy !== null}
                            title={
                                actions.canShareFile
                                    ? 'Share the quote as an image'
                                    : 'Your browser can’t share files, so this saves the image'
                            }
                            className={ACTION_SECONDARY}
                        >
                            <HugeiconsIcon
                                icon={
                                    actions.busy === 'image'
                                        ? Share08Icon
                                        : Image01Icon
                                }
                                size={14}
                                className="shrink-0"
                            />
                            {actions.busy === 'image'
                                ? 'Preparing…'
                                : actions.canShareFile
                                  ? 'Share image'
                                  : 'Save image'}
                        </button>
                    </div>
                </FloatingLayer>
            ) : null}

            <ShareToast message={actions.toast} surface="header" />
        </>
    )
}
