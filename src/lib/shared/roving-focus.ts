/**
 * Arrow-key movement between the buttons of a small popover.
 * - `toolbar`: any arrow steps one button, wrapping; nothing moves until a
 *   button already has focus.
 * - `menu`: up and down step, wrapping; Home and End jump to either end.
 */
export type FocusPattern = 'toolbar' | 'menu'

/** The index to focus next, or null when the key does not move focus. */
export function nextFocusIndex(
    key: string,
    index: number,
    count: number,
    pattern: FocusPattern
): number | null {
    if (count === 0) return null
    if (pattern === 'toolbar') {
        const step =
            key === 'ArrowRight' || key === 'ArrowDown'
                ? 1
                : key === 'ArrowLeft' || key === 'ArrowUp'
                  ? -1
                  : 0
        if (!step || index === -1) return null
        return (index + step + count) % count
    }
    switch (key) {
        case 'ArrowDown':
            return (index + 1) % count
        case 'ArrowUp':
            return (index - 1 + count) % count
        case 'Home':
            return 0
        case 'End':
            return count - 1
        default:
            return null
    }
}
