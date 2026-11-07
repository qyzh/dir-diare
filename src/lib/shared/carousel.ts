/** Index `i` wrapped into 0..n-1, so stepping past either end comes around. */
export function wrapIndex(i: number, n: number): number {
    return ((i % n) + n) % n
}

/**
 * Where item `index` sits relative to the `active` one in a ring of `n`:
 * 0 is centre, -1 the left neighbour, 1 the right one, and so on, taking the
 * shorter way round. With an even count the opposite item goes right.
 */
export function ringOffset(index: number, active: number, n: number): number {
    const ahead = wrapIndex(index - active, n)
    return ahead > n / 2 ? ahead - n : ahead
}
