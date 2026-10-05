'use client'

import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    BoldIcon,
    ItalicIcon,
    StrikethroughIcon,
    CodeIcon,
    Link02Icon,
    HighlighterIcon,
    CircleIcon,
    TextUnderlineIcon,
    InformationCircleIcon,
    QuoteDownIcon,
} from '@hugeicons/core-free-icons'

export type PreviewFormatAction = {
    icon: IconSvgObject
    title: string
    iconColor?: string
    open: string
    close: string
}

// Pilot subset: inline wraps first, block wrappers (callout/quote) last.
// Applied by splicing open + selected + close into the matching source block.
export const PREVIEW_FORMAT_ACTIONS: PreviewFormatAction[] = [
    { icon: BoldIcon, title: 'Bold', open: '**', close: '**' },
    { icon: ItalicIcon, title: 'Italic', open: '*', close: '*' },
    {
        icon: StrikethroughIcon,
        title: 'Strikethrough',
        open: '<Strike note="correction">',
        close: '</Strike>',
    },
    { icon: CodeIcon, title: 'Inline code', open: '`', close: '`' },
    { icon: Link02Icon, title: 'Link', open: '[', close: '](url)' },
    {
        icon: HighlighterIcon,
        iconColor: '#c9a84e',
        title: 'Mark: yellow',
        open: '<mark color="yellow">',
        close: '</mark>',
    },
    {
        icon: HighlighterIcon,
        iconColor: '#6db87a',
        title: 'Mark: green',
        open: '<mark color="green">',
        close: '</mark>',
    },
    {
        icon: CircleIcon,
        iconColor: '#c07070',
        title: 'Circle: red',
        open: '<Circle color="red">',
        close: '</Circle>',
    },
    {
        icon: TextUnderlineIcon,
        iconColor: '#c07070',
        title: 'Underline: red',
        open: '<Underline color="red">',
        close: '</Underline>',
    },
    {
        icon: InformationCircleIcon,
        iconColor: '#5b8dd9',
        title: 'Callout: info',
        open: '\n<Callout type="info">\n',
        close: '\n</Callout>\n',
    },
    {
        icon: QuoteDownIcon,
        title: 'Blockquote: accent',
        open: '\n<Blockquote model="accent">\n',
        close: '\n</Blockquote>\n',
    },
]

export interface PreviewSelection {
    text: string
    /** Top-level block index, -1 when the anchor can't be mapped. */
    blockIndex: number
    /** Popup anchor relative to the preview wrapper (includes its scroll). */
    top: number
    left: number
    below: boolean
}

const MAX_SELECTION_LENGTH = 500

/**
 * Read the current window selection if it lives inside `wrapEl`'s rendered
 * preview. Returns null for collapsed, oversized, unmapped, or code-block
 * selections — the caller should hide the popup in those cases.
 */
export function readPreviewSelection(
    wrapEl: HTMLElement
): PreviewSelection | null {
    const root =
        (wrapEl.querySelector('.journal-article-body') as HTMLElement | null) ??
        wrapEl
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null
    const text = sel.toString()
    if (!text || !text.trim() || text.length > MAX_SELECTION_LENGTH) return null
    const anchor = sel.anchorNode
    if (!anchor || !root.contains(anchor)) return null
    const anchorEl =
        anchor instanceof HTMLElement ? anchor : anchor.parentElement
    // Never offer formatting inside code — wrapping would corrupt it.
    if (anchorEl?.closest('pre, code')) return null

    // Map to the top-level rendered block so it lines up with
    // splitMarkdownBlocks() source blocks.
    let blockIndex = -1
    let cur: Node | null =
        anchor instanceof Element ? anchor : anchor.parentElement
    while (cur && cur !== root) {
        if (cur.parentElement === root && cur instanceof HTMLElement) {
            blockIndex = Array.from(root.children).indexOf(cur)
            break
        }
        cur = cur.parentNode
    }

    const range = sel.getRangeAt(0)
    const r = range.getBoundingClientRect()
    const c = wrapEl.getBoundingClientRect()
    // Zero-area rect (e.g. selection across block boundary quirk) — bail.
    if (!r.width && !r.height) return null
    const width = wrapEl.clientWidth || 320
    const left = Math.max(
        100,
        Math.min(r.left - c.left + wrapEl.scrollLeft + r.width / 2, width - 100)
    )
    const top = r.top - c.top + wrapEl.scrollTop
    return { text, blockIndex, top, left, below: top < 52 }
}

export default function PreviewSelectionToolbar({
    top,
    left,
    below,
    onPick,
}: {
    top: number
    left: number
    below: boolean
    onPick: (action: PreviewFormatAction) => void
}) {
    return (
        <div
            role="toolbar"
            aria-label="Format selection"
            className="absolute z-[60] flex max-w-[calc(100%-16px)] items-center gap-px overflow-x-auto rounded border border-line bg-bg-card p-1 shadow-xl"
            style={{
                top,
                left,
                transform: below
                    ? 'translate(-50%, 8px)'
                    : 'translate(-50%, calc(-100% - 8px))',
            }}
            onMouseDown={(e) => e.preventDefault()}
        >
            {PREVIEW_FORMAT_ACTIONS.map((action) => (
                <button
                    key={action.title}
                    type="button"
                    title={action.title}
                    onClick={() => onPick(action)}
                    className="flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[3px] border border-transparent bg-transparent text-text-muted transition-[color,border-color,background-color] duration-100 hover:border-line hover:bg-bg-hover hover:text-accent"
                    style={
                        action.iconColor
                            ? { color: action.iconColor }
                            : undefined
                    }
                >
                    <HugeiconsIcon icon={action.icon} size={14} />
                </button>
            ))}
        </div>
    )
}
