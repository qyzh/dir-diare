import type { Size, TriggerRect } from './popover-placement'

/** A passage shorter or longer than this is not offered for sharing. */
export const MIN_SELECTION_LENGTH = 35
export const MAX_SELECTION_LENGTH = 1200

/** How long a selection must stay put before the menu follows it. */
export const SELECTION_SETTLE_MS = 220

/**
 * The selected passage as one line of text, or `null` when it is too short or
 * too long to share. A selection that spans paragraphs arrives with line
 * breaks; the preview and the copied quote read better without them.
 */
export function shareableSelection(raw: string): string | null {
    const text = raw.replace(/\s+/g, ' ').trim()
    if (text.length < MIN_SELECTION_LENGTH) return null
    if (text.length > MAX_SELECTION_LENGTH) return null
    return text
}

/**
 * Where the menu's pointer sits along its edge, measured from the menu's left
 * edge: under the end of the selected passage, kept clear of the corners.
 */
export function pointerOffset(
    anchorRight: number,
    menuLeft: number,
    menuWidth: number,
    inset = 14
): number {
    const max = Math.max(inset, menuWidth - inset)
    return Math.min(Math.max(anchorRight - menuLeft, inset), max)
}

/**
 * Whether the selection's anchor line is still on screen. While the reader
 * scrolls, the menu follows its anchor and goes away once the line has left
 * the viewport, instead of being left floating over unrelated text.
 */
export function anchorInView(
    anchor: TriggerRect,
    viewport: Size,
    margin = 0
): boolean {
    return anchor.bottom > margin && anchor.top < viewport.height - margin
}

/** A shareable passage and the last line it ends on. */
export interface SelectedPassage {
    text: string
    anchor: TriggerRect
}

/** Same text on the same line: the menu need not move or re-render. */
export function sameSelection(
    a: SelectedPassage | null,
    b: SelectedPassage
): boolean {
    return (
        !!a &&
        a.text === b.text &&
        a.anchor.top === b.anchor.top &&
        a.anchor.left === b.anchor.left &&
        a.anchor.right === b.anchor.right &&
        a.anchor.bottom === b.anchor.bottom
    )
}
