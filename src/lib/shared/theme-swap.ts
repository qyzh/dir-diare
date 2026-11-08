/**
 * The two reveals a theme change can play, chosen at random each time:
 * an ink circle growing from the chosen card, or graph-paper tiles turning
 * over in a wave from it.
 */
export type SwapStyle = 'circle' | 'tiles'

export const SWAP_STYLES: readonly SwapStyle[] = ['circle', 'tiles']

/** `random` is a number in [0, 1), e.g. Math.random(). */
export function pickSwapStyle(random: number): SwapStyle {
    const i = Math.min(SWAP_STYLES.length - 1, Math.floor(random * 2))
    return SWAP_STYLES[Math.max(0, i)]
}

/** Radius that reaches every corner of a w×h viewport from (x, y). */
export function coverRadius(x: number, y: number, w: number, h: number) {
    return Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
}

/** Share of the wave spent travelling; the rest lets the last tiles grow. */
const TRAVEL = 0.65

/**
 * How far one tile has turned (0 hidden, 1 full) at overall progress `p`,
 * for a tile at normalised distance `d` (0 at the origin, 1 farthest).
 * Near tiles start first; every tile is full when p reaches 1.
 */
export function tileProgress(p: number, d: number): number {
    const q = (p - d * TRAVEL) / (1 - TRAVEL)
    return Math.min(1, Math.max(0, q))
}
