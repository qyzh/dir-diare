import { clearDotFrame, mulberry32, placeDot, type DotFrame } from './dot-field'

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

/** What a dune frame depends on besides the field. */
export interface DuneFrameInput {
    width: number
    height: number
    /** Seconds since the animation started; ignored for a still frame. */
    t: number
    /** Reduced motion: no drift, no twinkle, no pointer. */
    still: boolean
    /** The pointer in canvas pixels; far off screen when absent. */
    pointer: { x: number; y: number }
    /** Where the gate sits (`[data-dune-ring]`), or null to centre it. */
    ring: Rect | null
    /** The text to keep readable (`[data-dune-clear]`), or null. */
    clear: Rect | null
}

/**
 * Places every dot of the dune field for one frame and returns the gate's
 * centre. The terrain slides so its valley sits under the gate; shadowed
 * ground thins out so the ridges read as forms; the pointer shoves nearby dots
 * away; dots near the text are thinned and dimmed so it stays readable.
 */
export function placeDunes(
    field: DuneField,
    frame: DotFrame,
    input: DuneFrameInput
): { gx: number; gy: number } {
    const { width: w, height: h, still, ring, clear } = input
    const t = still ? 0 : input.t
    const { x: mx, y: my } = input.pointer
    const gx = ring ? (ring.left + ring.right) / 2 : w / 2
    const gy = ring ? (ring.top + ring.bottom) / 2 : h * 0.34
    // The terrain is laid out around its own valley; slide it so the
    // valley sits under the gate.
    const lift = gy - valleyY(h)
    const margin = Math.max(24, w * 0.07)

    clearDotFrame(frame)
    const top = DUNE_LEVELS - 1
    const pushRadius = Math.max(40, w * 0.13)

    for (let i = 0; i < field.count; i++) {
        let level = field.level[i]
        let x: number
        let y: number
        let size = field.big[i] ? 2 : 1

        if (field.star[i]) {
            x = field.sx[i]
            y = field.sy[i]
            if (!still) {
                const s = Math.sin(t * 1.2 + field.phase[i] * 3)
                if (s > 0.94) level = Math.min(top, level + 2)
                else if (s < -0.92) level = Math.max(1, level - 2)
            }
        } else {
            const u = field.u[i]
            const d = field.d[i]
            const y0 = duneHeight(u, d, t)
            const lit = duneLight(y0, duneHeight(u, d - SLOPE_STEP, t))
            const jitter = field.jitter[i]
            // Shadowed ground thins out so the ridges read as forms.
            if (jitter > 0.14 + 0.86 * lit) continue
            level = Math.max(
                1,
                Math.min(top, Math.round(1 + lit * 5.6 + (jitter - 0.5) * 0.8))
            )
            size = d > 0.9 && jitter > 0.7 ? 2 : 1
            x = gx + u * w * 0.5
            y = duneScreenY(h, d, y0) + lift
        }

        if (!still) {
            const push = pushAway(x, y, mx, my, pushRadius, w * 0.05)
            if (push.amount > 0) {
                x += push.dx
                y += push.dy
                if (push.amount > w * 0.012) level = Math.max(1, level - 1)
            }
        }

        // Keep the text readable: thin the dots out in proportion to how
        // close they are to it, and dim the ones that stay.
        const shade = clearShade(x, y, clear, margin)
        if (shade > 0) {
            if (field.keep[i] < shade * 0.94) continue
            level = Math.max(1, level - Math.round(3.2 * shade))
        }

        placeDot(frame, i, x, y, size, level)
    }
    return { gx, gy }
}

/**
 * The gate: a ring of bright pixels with a stepped halo that breathes and
 * flares as the pointer approaches, and a faint glow inside on a fixed spiral
 * so it never flickers.
 */
export function paintGate(
    ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect'>,
    colors: readonly string[],
    gate: { gx: number; gy: number },
    input: Pick<DuneFrameInput, 'height' | 't' | 'still' | 'pointer'>
): void {
    const { gx, gy } = gate
    const { height: h, still, pointer } = input
    const t = still ? 0 : input.t
    const r = Math.round(Math.min(22, Math.max(12, 0.034 * h)))
    const breath = still ? 0 : Math.sin(t * 1.4)
    const near = still
        ? 0
        : Math.max(
              0,
              1 - Math.hypot(pointer.x - gx, pointer.y - gy) / (0.45 * h)
          )
    const top = DUNE_LEVELS - 1
    const rings = [
        { r: r + 5 + Math.round(near * 5), level: 1 + (near > 0.3 ? 1 : 0) },
        {
            r: r + 3 + Math.round(near * 3),
            level: 2 + (breath > 0.3 ? 1 : 0) + (near > 0.5 ? 1 : 0),
        },
        { r: r + 1, level: 4 + (breath > 0 ? 1 : 0) },
        { r, level: top },
        { r: r - 1, level: 6 },
    ]
    for (const ring of rings) {
        ctx.fillStyle = colors[Math.min(top, ring.level)]
        const n = Math.ceil(ring.r * 8)
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2
            ctx.fillRect(
                Math.round(gx + Math.cos(a) * ring.r),
                Math.round(gy + Math.sin(a) * ring.r),
                1,
                1
            )
        }
    }
    ctx.fillStyle = colors[2]
    for (let i = 0; i < 40; i++) {
        const a = i * 2.399963
        const rr = Math.sqrt((i + 0.5) / 40) * (r - 3)
        ctx.fillRect(
            Math.round(gx + Math.cos(a) * rr),
            Math.round(gy + Math.sin(a) * rr),
            1,
            1
        )
    }
}
