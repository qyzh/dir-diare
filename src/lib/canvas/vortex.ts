import { clearDotFrame, mulberry32, placeDot, type DotFrame } from './dot-field'

/**
 * The stippled black hole behind the 404 page: where every dot sits and how
 * bright it is. The component draws it; nothing here touches the DOM.
 *
 * Two kinds of dots share one canvas:
 * - disk dots, on a tilted disk around the hole, packed into a bright ring
 *   and wound into spiral arms (they can orbit);
 * - stars, fixed on screen, kept out of the hole.
 *
 * Brightness is a whole step in `0..VORTEX_LEVELS - 1`, never an opacity, so
 * the field shades in steps like the rest of the pixel art.
 */

/** Brightness steps, dimmest to brightest. Step 0 is not drawn. */
export const VORTEX_LEVELS = 7

/** Dots per pixel of canvas. */
const DENSITY = 1 / 17
/** Upper bound on dots, so a large screen does not cost more to draw. */
export const MAX_DOTS = 30000

const ARMS = 8
const TILT = 0.58
const ROTATION = -0.52
/** Share of the dots that are stars. */
const STAR_SHARE = 0.3

export interface VortexLayout {
    width: number
    height: number
    /** Centre of the hole. */
    cx: number
    cy: number
    /** Radius of the hole, in the disk's own (untilted) plane. */
    rc: number
    tilt: number
    cosR: number
    sinR: number
    /** True when the page is wider than it is tall. */
    wide: boolean
}

export interface VortexField {
    count: number
    /** 0 for a disk dot, 1 for a star. */
    kind: Uint8Array
    /** Disk dots: radius and starting angle on the disk. */
    r: Float32Array
    th: Float32Array
    /** Stars: fixed screen position. */
    sx: Float32Array
    sy: Float32Array
    level: Uint8Array
    /** 1 when the dot is drawn two pixels wide. */
    big: Uint8Array
    /** A random phase per dot, for twinkling. */
    phase: Float32Array
}

/** Where the hole sits for a canvas of this size. */
export function vortexLayout(width: number, height: number): VortexLayout {
    const wide = width >= height
    // The text block takes the lower part of the page, so the hole rides high.
    const cx = width * (wide ? 0.64 : 0.62)
    const cy = height * (wide ? 0.36 : 0.3)
    const scale = Math.min(width, height * 1.15)
    return {
        width,
        height,
        cx,
        cy,
        rc: 0.16 * scale,
        tilt: TILT,
        cosR: Math.cos(ROTATION),
        sinR: Math.sin(ROTATION),
        wide,
    }
}

/** How many dots a canvas of this size holds. */
export function vortexCount(width: number, height: number): number {
    return Math.min(MAX_DOTS, Math.floor(width * height * DENSITY))
}

/** A point's distance from the hole's centre, measured on the tilted disk. */
export function diskRadius(layout: VortexLayout, x: number, y: number) {
    const dx = x - layout.cx
    const dy = y - layout.cy
    const u = dx * layout.cosR + dy * layout.sinR
    const v = (-dx * layout.sinR + dy * layout.cosR) / layout.tilt
    return Math.hypot(u, v)
}

/**
 * 0 away from the text block, up to 1 right behind it. The page's text sits
 * low and to the left (or across the whole width on a narrow screen), and
 * dots there are dimmed so it stays readable.
 */
export function textShade(u: number, v: number, wide: boolean): number {
    const across = wide ? clamp01((0.66 - u) / 0.16) : 1
    const down = clamp01((v - 0.46) / 0.14)
    return across * down
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

export function buildVortex(layout: VortexLayout, seed = 404): VortexField {
    const { width, height, rc } = layout
    const count = vortexCount(width, height)
    const rand = mulberry32(seed)
    const expo = () => -Math.log(1 - rand())

    const field: VortexField = {
        count,
        kind: new Uint8Array(count),
        r: new Float32Array(count),
        th: new Float32Array(count),
        sx: new Float32Array(count),
        sy: new Float32Array(count),
        level: new Uint8Array(count),
        big: new Uint8Array(count),
        phase: new Float32Array(count),
    }

    for (let i = 0; i < count; i++) {
        field.phase[i] = rand() * Math.PI * 2

        if (rand() < STAR_SHARE) {
            field.kind[i] = 1
            let x = 0
            let y = 0
            do {
                x = rand() * width
                y = rand() * height
            } while (diskRadius(layout, x, y) < rc * 1.12)
            field.sx[i] = x
            field.sy[i] = y
            field.level[i] = 2 + Math.floor(rand() * rand() * 4)
            field.big[i] = rand() < 0.03 ? 1 : 0
            continue
        }

        const pick = rand()
        let r: number
        if (pick < 0.04) r = rc * (0.5 + rand() * 0.5)
        // faint funnel inside the hole
        else if (pick < 0.5) r = rc * (1 + expo() * 0.16)
        // tight bright ring
        else if (pick < 0.85) r = rc * (1.05 + expo() * 0.7)
        // inner arms
        else r = rc * (1.1 + expo() * 1.7) // wide outer swirl

        const arm = Math.floor(rand() * ARMS)
        const wind = 2.3 * Math.log(Math.max(r, rc) / rc)
        const scatter = (rand() + rand() + rand() - 1.5) * 0.3
        field.r[i] = r
        field.th[i] = arm * ((Math.PI * 2) / ARMS) + scatter + wind

        if (r < rc) {
            field.level[i] = 1 + (rand() < 0.3 ? 1 : 0)
        } else {
            const near = Math.exp(-((r - rc) / rc) * 1.1)
            field.level[i] = Math.max(
                1,
                Math.min(
                    VORTEX_LEVELS - 2,
                    Math.round(1 + near * 3.1 + rand() * 1.9 - 0.5)
                )
            )
            field.big[i] = near > 0.6 && rand() < 0.1 ? 1 : 0
        }
    }

    return field
}

/** Angular speed (rad/s) of a disk dot at radius `r`: inner dots orbit faster. */
export function orbitSpeed(rc: number, r: number): number {
    return 0.14 * Math.pow(rc / Math.max(r, rc * 0.5), 1.4)
}

/**
 * Eases an offset towards its target: about 63% of the way in a quarter of a
 * second, whatever the frame rate.
 */
export function easeOffset(current: number, target: number, dt: number) {
    return current + (target - current) * (1 - Math.exp(-dt * 4))
}

/** What a vortex frame depends on besides the field and its layout. */
export interface VortexFrameInput {
    width: number
    height: number
    /** Seconds since the animation started; ignored for a still frame. */
    t: number
    /** Reduced motion: no orbit, no twinkle. */
    still: boolean
    /** How far the hole has drifted towards the pointer, in canvas pixels. */
    offset: { x: number; y: number }
}

/**
 * Places every dot of the vortex for one frame. Disk dots orbit the hole, the
 * inner ones faster; stars drift a little with the hole and twinkle in whole
 * steps; dots behind the page text are dimmed so it stays readable.
 */
export function placeVortex(
    field: VortexField,
    layout: VortexLayout,
    frame: DotFrame,
    input: VortexFrameInput
): void {
    const { width: w, height: h, t, still } = input
    const { x: ox, y: oy } = input.offset
    const { cx, cy, rc, tilt, cosR, sinR, wide } = layout
    const ccx = cx + ox
    const ccy = cy + oy
    clearDotFrame(frame)

    for (let i = 0; i < field.count; i++) {
        let level = field.level[i]
        let x: number
        let y: number

        if (field.kind[i]) {
            x = field.sx[i] + ox * 0.35
            y = field.sy[i] + oy * 0.35
            if (!still) {
                const s = Math.sin(t * 1.3 + field.phase[i] * 3.1)
                if (s > 0.93) level = Math.min(VORTEX_LEVELS - 1, level + 2)
                else if (s < -0.9) level = Math.max(0, level - 1)
            }
        } else {
            const r = field.r[i]
            const a = still ? field.th[i] : field.th[i] + t * orbitSpeed(rc, r)
            const dx = r * Math.cos(a)
            const dy = r * Math.sin(a) * tilt
            x = ccx + dx * cosR - dy * sinR
            y = ccy + dx * sinR + dy * cosR
            if (field.phase[i] % 1 > 0.985)
                level = Math.min(VORTEX_LEVELS - 1, level + 1)
        }

        const shade = textShade(x / w, y / h, wide)
        if (shade > 0) level = Math.max(0, level - Math.round(2.4 * shade))
        placeDot(frame, i, x, y, field.big[i] ? 2 : 1, level)
    }
}
