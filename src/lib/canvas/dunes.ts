/**
 * The dotted dune landscape behind the unauthorized page: where every dot
 * sits and how bright it is. The component draws it; nothing here touches
 * the DOM.
 *
 * Two kinds of dots share one canvas:
 * - terrain dots, spread over rows from far (top) to near (bottom) and lifted
 *   by a height field into ridges around a dark valley, where the gate sits.
 *   Faces turned towards the viewer catch the light and shadowed ground thins
 *   out, so the ridges read as forms;
 * - stars, fixed on screen.
 *
 * Brightness is a whole step in `0..DUNE_LEVELS - 1`, never an opacity.
 */

/** Brightness steps, dimmest to brightest. Step 0 is not drawn. */
export const DUNE_LEVELS = 8

/** Dots per pixel of canvas. */
const DENSITY = 1 / 11
/** Upper bound on dots, so a large screen does not cost more to draw. */
export const MAX_DOTS = 34000

const STAR_SHARE = 0.07
/** The row (0 far, 1 near) where the valley, and so the gate, sits. */
export const VALLEY_ROW = 0.46
/** How far a full-height ridge lifts a dot, as a share of the canvas height. */
const LIFT = 0.4
/** Sampling step towards the far side, for the slope that lights a dot. */
export const SLOPE_STEP = 0.03

export interface DuneField {
    count: number
    /** 1 for a star, 0 for a terrain dot. */
    star: Uint8Array
    /** Terrain dots: position across (-1.15..1.15) and row (0 far, 1 near). */
    u: Float32Array
    d: Float32Array
    /** A random 0..1 per dot, to vary brightness and thin the shadows. */
    jitter: Float32Array
    /** A second random 0..1 per dot, to thin the dots behind the text. */
    keep: Float32Array
    phase: Float32Array
    /** Stars: fixed screen position and brightness step. */
    sx: Float32Array
    sy: Float32Array
    level: Uint8Array
    /** 1 when the dot is drawn two pixels wide. */
    big: Uint8Array
}

export interface Rect {
    left: number
    top: number
    right: number
    bottom: number
}

/** A small seeded generator, so the field looks the same on every load. */
export function mulberry32(seed: number): () => number {
    let a = seed | 0
    return () => {
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function hash(a: number, b: number): number {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/** Smooth value noise in 0..1. */
function noise(x: number, y: number): number {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const u = xf * xf * (3 - 2 * xf)
    const v = yf * yf * (3 - 2 * yf)
    const a = hash(xi, yi)
    const b = hash(xi + 1, yi)
    const c = hash(xi, yi + 1)
    const d = hash(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Three octaves of noise, weighted towards the broad shapes. */
function fbm(x: number, y: number): number {
    return (
        0.62 * noise(x, y) +
        0.27 * noise(x * 2 + 7.3, y * 2 + 3.1) +
        0.11 * noise(x * 4 + 1.7, y * 4 + 9.2)
    )
}

const smoothstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Height of the ground at `(u, d)` and time `t` (seconds), roughly 0..2.
 * The valley around the gate stays low and the ridges rise away from it;
 * `t` slides the ridges slowly towards the viewer.
 */
export function duneHeight(u: number, d: number, t: number): number {
    const rr = Math.hypot(u * 0.8, (d - VALLEY_ROW) * 1.5)
    const m = smoothstep(0.1, 0.75, rr)
    const n = fbm(u * 1.1 + 3.1, d * 1.8 + t * 0.05)
    return (
        Math.pow(m, 1.2) * (0.04 + 2.4 * Math.pow(n, 2.2)) +
        (1 - m) * 0.05 * fbm(u * 3 + t * 0.08, d * 3)
    )
}

/**
 * How lit the ground is, 0..1, from its height `y` and the height `yFar` a
 * step further away: ground that rises away from the viewer faces the viewer.
 */
export function duneLight(y: number, yFar: number): number {
    return clamp01(0.1 + ((yFar - y) / SLOPE_STEP) * 0.5 + y * 0.5)
}

/** Where `d` and the ground height land on a canvas of this height. */
export function duneScreenY(height: number, d: number, y: number): number {
    return height * (0.06 + 0.98 * Math.pow(d, 1.7)) - y * height * LIFT
}

/** Where the valley's centre sits on a canvas of this height. */
export function valleyY(height: number): number {
    return duneScreenY(height, VALLEY_ROW, 0)
}

/** How many dots a canvas of this size holds. */
export function duneCount(width: number, height: number): number {
    return Math.min(MAX_DOTS, Math.floor(width * height * DENSITY))
}

export function buildDunes(
    width: number,
    height: number,
    seed = 77
): DuneField {
    const count = duneCount(width, height)
    const rand = mulberry32(seed)
    const field: DuneField = {
        count,
        star: new Uint8Array(count),
        u: new Float32Array(count),
        d: new Float32Array(count),
        jitter: new Float32Array(count),
        keep: new Float32Array(count),
        phase: new Float32Array(count),
        sx: new Float32Array(count),
        sy: new Float32Array(count),
        level: new Uint8Array(count),
        big: new Uint8Array(count),
    }
    for (let i = 0; i < count; i++) {
        field.phase[i] = rand() * Math.PI * 2
        field.keep[i] = rand()
        if (rand() < STAR_SHARE) {
            field.star[i] = 1
            field.sx[i] = rand() * width
            field.sy[i] = rand() * height
            field.level[i] = 3 + Math.floor(rand() * rand() * 5)
            field.big[i] = rand() < 0.12 ? 1 : 0
            continue
        }
        field.u[i] = (rand() * 2 - 1) * 1.15
        field.d[i] = rand()
        field.jitter[i] = rand()
    }
    return field
}

/**
 * 0 away from the text, up to 1 on it. Dots near the text block are dimmed
 * so it stays readable; `margin` is how far the fade reaches beyond it.
 */
export function clearShade(
    x: number,
    y: number,
    rect: Rect | null,
    margin: number
): number {
    if (!rect) return 0
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const dy = Math.max(rect.top - y, 0, y - rect.bottom)
    return clamp01(1 - Math.hypot(dx, dy) / Math.max(1, margin))
}

/**
 * How far to push a dot at `(x, y)` away from a pointer at `(px, py)`: the
 * dots under the pointer are shoved outwards, less the further they are.
 */
export function pushAway(
    x: number,
    y: number,
    px: number,
    py: number,
    radius: number,
    strength: number
): { dx: number; dy: number; amount: number } {
    const ox = x - px
    const oy = y - py
    const dist = Math.hypot(ox, oy)
    if (dist >= radius || dist < 0.01) return { dx: 0, dy: 0, amount: 0 }
    const amount = Math.pow(1 - dist / radius, 2) * strength
    return { dx: (ox / dist) * amount, dy: (oy / dist) * amount, amount }
}
