export interface TriggerRect {
    top: number
    left: number
    right: number
    bottom: number
}

export interface Size {
    width: number
    height: number
}

export interface Placement {
    // Distance from the viewport top.
    top: number
    // Distance from the viewport left.
    left: number
    // Cap for the panel so it never spills past the viewport.
    maxHeight: number
    align: 'start' | 'end'
    side: 'below' | 'above'
}

const GAP = 8
const PADDING = 8

// Places a fixed popover next to its trigger without leaving the viewport.
//
// Horizontal: prefer the trigger's right edge (align `end`), fall back to its
// left edge (align `start`), and clamp into the viewport when the panel is
// wider than either side.
//
// Vertical: open below the trigger, flip above it when the bottom runs out,
// and always return the chosen side's available room as `maxHeight` so the
// caller scrolls the panel instead of overflowing.
export function computeMenuPlacement({
    trigger,
    menu,
    viewport,
    gap = GAP,
    padding = PADDING,
}: {
    trigger: TriggerRect
    menu: Size
    viewport: Size
    gap?: number
    padding?: number
}): Placement {
    const align =
        menu.width + padding <= viewport.width - trigger.right ? 'end' : 'start'

    const desiredLeft =
        align === 'end' ? trigger.right - menu.width : trigger.left
    const maxLeft = Math.max(padding, viewport.width - menu.width - padding)
    const left = Math.min(Math.max(desiredLeft, padding), maxLeft)

    const spaceBelow = Math.max(0, viewport.height - trigger.bottom - gap)
    const spaceAbove = Math.max(0, trigger.top - gap)
    const side: 'below' | 'above' = spaceBelow >= spaceAbove ? 'below' : 'above'
    const maxHeight = side === 'below' ? spaceBelow : spaceAbove
    const top =
        side === 'below'
            ? trigger.bottom + gap
            : Math.max(padding, trigger.top - gap - menu.height)

    return { top, left, maxHeight, align, side }
}

export function samePlacement(a: Placement | null, b: Placement): boolean {
    if (!a) return false
    return (
        a.top === b.top &&
        a.left === b.left &&
        a.maxHeight === b.maxHeight &&
        a.align === b.align &&
        a.side === b.side
    )
}
