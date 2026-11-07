/**
 * What the stippled canvas scenes (dunes, vortex) share: a seeded generator,
 * the brightness ramp, the coarser grid on big screens, and the frame buffer
 * that sorts dots into brightness levels so each level is painted with one
 * fill colour. Each scene decides where its dots go; this paints them.
 */

/** About 30 frames a second: nothing in these scenes moves fast. */
export const DOT_FRAME_MS = 33

/** Canvas pixels per CSS pixel: a coarser grid on big screens keeps the cost flat. */
export function gridScale(cssWidth: number): number {
    return cssWidth > 1000 ? 2 : 1
}

/** A small seeded generator, so a field looks the same on every load. */
export function mulberry32(seed: number): () => number {
    let a = seed | 0
    return () => {
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function hexToRgb(hex: string): [number, number, number] {
    const n = parseInt(hex.replace('#', ''), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * Brightness steps from `fromHex` (the page background) to `toHex` (the
 * brightest ink), one CSS colour per stop in 0..1.
 */
export function levelRamp(
    fromHex: string,
    toHex: string,
    stops: readonly number[]
): string[] {
    const from = hexToRgb(fromHex)
    const to = hexToRgb(toHex)
    return stops.map((t) => {
        const [r, g, b] = from.map((c, i) => Math.round(c + (to[i] - c) * t))
        return `rgb(${r} ${g} ${b})`
    })
}

/** Where each dot lands this frame, grouped by brightness level. */
export interface DotFrame {
    px: Float32Array
    py: Float32Array
    size: Uint8Array
    /** Dot indexes per level, in the order they were placed. */
    buckets: Uint32Array[]
    counts: Uint32Array
}

export function createDotFrame(dots: number, levels: number): DotFrame {
    return {
        px: new Float32Array(dots),
        py: new Float32Array(dots),
        size: new Uint8Array(dots),
        buckets: Array.from({ length: levels }, () => new Uint32Array(dots)),
        counts: new Uint32Array(levels),
    }
}

/** Starts a new frame; dots placed before this are forgotten. */
export function clearDotFrame(frame: DotFrame): void {
    frame.counts.fill(0)
}

/** Places dot `i` at (x, y), `size` canvas pixels square, at `level`. */
export function placeDot(
    frame: DotFrame,
    i: number,
    x: number,
    y: number,
    size: number,
    level: number
): void {
    frame.px[i] = x
    frame.py[i] = y
    frame.size[i] = size
    frame.buckets[level][frame.counts[level]++] = i
}

/**
 * Paints the background in level 0's colour, then every placed dot level by
 * level, darkest first. Level 0 dots are the background and are not drawn.
 */
export function paintDots(
    ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect'>,
    frame: DotFrame,
    colors: readonly string[],
    width: number,
    height: number
): void {
    ctx.fillStyle = colors[0]
    ctx.fillRect(0, 0, width, height)
    for (let level = 1; level < colors.length; level++) {
        const n = frame.counts[level]
        if (!n) continue
        ctx.fillStyle = colors[level]
        const list = frame.buckets[level]
        for (let j = 0; j < n; j++) {
            const i = list[j]
            const size = frame.size[i]
            ctx.fillRect(
                Math.round(frame.px[i]),
                Math.round(frame.py[i]),
                size,
                size
            )
        }
    }
}
