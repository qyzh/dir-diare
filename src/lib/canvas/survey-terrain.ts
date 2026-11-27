/**
 * The footer's survey terrain: a range of hills seen at an angle, drawn as
 * rows of dots like a point cloud. Pure math, no DOM: the canvas runtime in
 * `survey-scene.ts` draws what this module places.
 *
 * Coordinates: `u` runs across the sheet (0 left, 1 right) and `v` into it
 * (0 far, 1 near). Heights are roughly 0..1.
 */

/** Hills as `[u, v, height, spread]`; fixed, so the land is the same each visit. */
const PEAKS: readonly (readonly [number, number, number, number])[] = [
    [0.16, 0.34, 0.55, 0.075],
    [0.4, 0.22, 0.95, 0.09],
    [0.6, 0.48, 0.62, 0.08],
    [0.8, 0.26, 0.78, 0.065],
    [0.29, 0.72, 0.32, 0.11],
    [0.92, 0.66, 0.38, 0.07],
    [0.05, 0.75, 0.3, 0.06],
]

/** Height between two contour lines. */
export const CONTOUR_STEP = 0.11

/** How far the pointer reaches, and how high it lifts the dots under it (CSS px). */
export const LIFT_RADIUS = 72
export const LIFT_MAX = 12

/** The intro: dots rise from a flat plane, left to right across the sheet. */
export const SWEEP_MS = 900
export const RISE_MS = 700

/** Dot tones, read from the theme by the scene. */
export const TONES = ['dot', 'ridge', 'contour', 'haze'] as const
export type Tone = (typeof TONES)[number]

/** Alpha steps per tone; a dot's alpha is `step / ALPHA_STEPS`. */
export const ALPHA_STEPS = 7

/** Fixed noise in 0..1, so the dots thin out the same way on every load. */
export function hash(a: number, b: number) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return n - Math.floor(n)
}

export function terrainHeight(u: number, v: number): number {
    let h = 0.06
    for (const [pu, pv, height, spread] of PEAKS)
        h +=
            height *
            Math.exp(
                -((u - pu) ** 2 + (v - pv) ** 2 * 0.7) / (2 * spread * spread)
            )
    return (
        h +
        0.05 * Math.sin(u * 23 + v * 7) +
        0.035 * Math.sin(u * 51 - v * 13) +
        0.03 * Math.sin(v * 40 + u * 3)
    )
}

/** Light in 0..1: height plus shading from the upper left. */
export function terrainLight(u: number, v: number): number {
    const e = 0.004
    const h = terrainHeight(u, v)
    const dx = (terrainHeight(u + e, v) - terrainHeight(u - e, v)) / (2 * e)
    const dy = (terrainHeight(u, v + e) - terrainHeight(u, v - e)) / (2 * e)
    const shade = -(dx * 0.6 + dy * 0.45) * 0.09
    return Math.max(0, Math.min(1, 0.06 + h * 0.8 + shade * 1.6))
}

/** Whether height `h` lies on a contour line. Every other level is drawn. */
export function isContour(h: number, tolerance = 0.006): boolean {
    const level = Math.round(h / CONTOUR_STEP)
    return (
        level > 0 &&
        level % 2 === 0 &&
        Math.abs(h - level * CONTOUR_STEP) < tolerance
    )
}

interface ProjectionConfig {
    horizonRatio: number
    nearRatio: number
    scaleBase: number
    scaleRange: number
    xSpread: number
    vPow: number
    hScale: number
}

const FULL_PROJECTION: ProjectionConfig = {
    horizonRatio: 0.34,
    nearRatio: 1.02,
    scaleBase: 0.5,
    scaleRange: 0.75,
    xSpread: 1.25,
    vPow: 1.2,
    hScale: 0.47,
}

const SHALLOW_PROJECTION: ProjectionConfig = {
    horizonRatio: 0.42,
    nearRatio: 1.04,
    scaleBase: 0.52,
    scaleRange: 0.68,
    xSpread: 1.22,
    vPow: 1.15,
    hScale: 0.5,
}

function projectWith(
    u: number,
    v: number,
    h: number,
    width: number,
    height: number,
    cfg: ProjectionConfig
) {
    const horizon = height * cfg.horizonRatio
    const scale = cfg.scaleBase + cfg.scaleRange * v
    return {
        x: width / 2 + (u - 0.5) * width * cfg.xSpread * scale,
        y:
            horizon +
            (height * cfg.nearRatio - horizon) * v ** cfg.vPow -
            h * height * cfg.hScale * scale,
        scale,
    }
}

/** Screen position of a terrain point, with nearer rows wider and lower. */
export function project(
    u: number,
    v: number,
    h: number,
    width: number,
    height: number
) {
    return projectWith(u, v, h, width, height, FULL_PROJECTION)
}

/**
 * Every dot to draw, sorted by style so the scene sets each colour, alpha
 * and size once. `y` is where a dot rests; `flatY` where it starts, before
 * the land rises. `delay` (0..1) orders the rise across the sheet.
 */
export interface TerrainDots {
    count: number
    x: Float32Array
    y: Float32Array
    flatY: Float32Array
    delay: Float32Array
    /** `toneIndex * 16 + (big ? 8 : 0) + alphaStep`; see `dotStyle`. */
    style: Uint8Array
}

export function dotStyle(style: number) {
    return {
        tone: TONES[style >> 4],
        size: style & 8 ? 2 : 1,
        alpha: (style & 7) / ALPHA_STEPS,
    }
}

const encode = (tone: number, big: boolean, alpha: number) =>
    tone * 16 +
    (big ? 8 : 0) +
    Math.max(1, Math.min(ALPHA_STEPS, Math.round(alpha * ALPHA_STEPS)))

interface RawTerrainDot {
    x: number
    y: number
    flat: number
    d: number
    s: number
}

interface GridConfig {
    cols: number
    rows: number
    densityBase: number
    densityLight: number
    lightPow: number
    lightScale: number
    contourTol: number
    contourBoost: number
    bigLight: number
    flat: boolean
    projection: ProjectionConfig
}

function sampleGridDots(
    width: number,
    height: number,
    cfg: GridConfig
): RawTerrainDot[] {
    const dots: RawTerrainDot[] = []
    for (let j = 0; j <= cfg.rows; j++) {
        const v = j / cfg.rows
        const near = 0.35 + 0.65 * v
        for (let i = 0; i <= cfg.cols; i++) {
            const u = i / cfg.cols
            const light = terrainLight(u, v)
            // Valleys thin out to dust; lit slopes fill in.
            if (hash(i, j) > cfg.densityBase + light * cfg.densityLight)
                continue
            const h = terrainHeight(u, v)
            const at = projectWith(u, v, h, width, height, cfg.projection)
            if (at.x < -2 || at.x > width + 2) continue
            const contour = isContour(h, cfg.contourTol)
            const alpha = (0.12 + light ** cfg.lightPow * cfg.lightScale) * near
            dots.push({
                x: at.x,
                y: at.y,
                flat: cfg.flat
                    ? at.y
                    : projectWith(u, v, 0, width, height, cfg.projection).y,
                d: u,
                s: encode(
                    contour ? 2 : light > 0.7 ? 1 : 0,
                    light > cfg.bigLight && at.scale > 0.9,
                    contour ? alpha + cfg.contourBoost : alpha
                ),
            })
        }
    }
    return dots
}

function packTerrainDots(dots: RawTerrainDot[]): TerrainDots {
    dots.sort((a, b) => a.s - b.s)
    const out: TerrainDots = {
        count: dots.length,
        x: new Float32Array(dots.length),
        y: new Float32Array(dots.length),
        flatY: new Float32Array(dots.length),
        delay: new Float32Array(dots.length),
        style: new Uint8Array(dots.length),
    }
    dots.forEach((dot, i) => {
        out.x[i] = dot.x
        out.y[i] = dot.y
        out.flatY[i] = dot.flat
        out.delay[i] = dot.d
        out.style[i] = dot.s
    })
    return out
}

export function buildTerrainDots(width: number, height: number): TerrainDots {
    const dots = sampleGridDots(width, height, {
        cols: Math.max(80, Math.round(width / 2.8)),
        rows: Math.max(48, Math.round(height / 5)),
        densityBase: 0.12,
        densityLight: 0.95,
        lightPow: 1.4,
        lightScale: 1.1,
        contourTol: 0.006,
        contourBoost: 0.3,
        bigLight: 0.75,
        flat: false,
        projection: FULL_PROJECTION,
    })

    // A little haze over the near ground.
    const haze = Math.round(width * 0.7)
    for (let k = 0; k < haze; k++) {
        const u = hash(k, 1)
        const v = 0.55 + 0.45 * hash(k, 2)
        const drop = 6 + hash(k, 4) * 30
        const at = project(u, v, terrainHeight(u, v), width, height)
        const flat = project(u, v, 0, width, height)
        if (at.y + drop > height || at.x < -2 || at.x > width + 2) continue
        dots.push({
            x: at.x,
            y: at.y + drop,
            flat: flat.y + drop,
            d: u,
            s: encode(3, false, 0.15 + 0.25 * hash(k, 3)),
        })
    }

    return packTerrainDots(dots)
}

/** Builds the compact ground-ridge dot cloud used by inner-page footers. */
export function buildShallowTerrainDots(
    width: number,
    height: number
): TerrainDots {
    const dots = sampleGridDots(width, height, {
        cols: Math.max(76, Math.round(width / 3.2)),
        rows: Math.max(22, Math.round(height / 4.2)),
        densityBase: 0.14,
        densityLight: 0.92,
        lightPow: 1.35,
        lightScale: 1.05,
        contourTol: 0.007,
        contourBoost: 0.28,
        bigLight: 0.76,
        flat: true,
        projection: SHALLOW_PROJECTION,
    })
    return packTerrainDots(dots)
}

/** How far into its rise a dot is (0..1) `elapsed` ms after the rise began. */
export function riseProgress(elapsed: number, delay: number): number {
    const t = (elapsed - delay * SWEEP_MS) / RISE_MS
    if (t <= 0) return 0
    if (t >= 1) return 1
    return 1 - (1 - t) ** 3
}

/** How high the pointer lifts a dot `distance` px away from it. */
export function liftAt(
    distance: number,
    radius = LIFT_RADIUS,
    max = LIFT_MAX
): number {
    if (distance >= radius) return 0
    return max * (1 - distance / radius) ** 2
}

/** Where an entry's pin stands: its foot on a hilltop, its top `height` above. */
export interface PinSpot {
    x: number
    y: number
    height: number
    /** Which side of the pin its label sits on, clear of the sheet's edge. */
    side: 'left' | 'right'
}

/**
 * One pin per entry, oldest on the left. Each stands on the highest ground
 * at its place across the sheet, in the far half so the title block in the
 * near right corner never covers it. Longer entries get taller pins.
 */
export function pinSpots(
    words: readonly number[],
    width: number,
    height: number
): PinSpot[] {
    const most = Math.max(1, ...words)
    const feet = words.map((count, i) => {
        const u =
            words.length === 1 ? 0.5 : 0.08 + (0.84 * i) / (words.length - 1)
        let bestV = 0.12
        for (let v = 0.12; v <= 0.5; v += 0.01)
            if (terrainHeight(u, v) > terrainHeight(u, bestV)) bestV = v
        return {
            ...project(u, bestV, terrainHeight(u, bestV), width, height),
            tall: 28 + 64 * Math.sqrt(Math.max(0, count) / most),
        }
    })
    // Shrink every pin by the same factor when one would poke out of the
    // top, so a longer entry still stands taller.
    const fit = Math.max(
        0.5,
        Math.min(1, ...feet.map((foot) => (foot.y - 12) / foot.tall))
    )
    return feet.map((foot) => ({
        x: foot.x,
        y: foot.y,
        height: Math.max(8, Math.min(foot.tall * fit, foot.y - 12)),
        side: foot.x > width * 0.62 ? 'left' : 'right',
    }))
}

export type TerrainMode = 'full' | 'shallow'

export const FIREFLY_COUNT = 6
export const SHALLOW_FIREFLY_COUNT = 4
export const SHALLOW_LIFT_RADIUS = 64
export const SHALLOW_LIFT_MAX = 9

export interface Firefly {
    u: number
    v: number
    phase: number
    speed: number
}

/** Six slow golden fireflies hovering low in the valley. */
export const FIREFLIES: readonly Firefly[] = Array.from(
    { length: FIREFLY_COUNT },
    (_, idx) => ({
        u: 0.14 + idx * 0.14,
        v: 0.66 + (idx % 3) * 0.08,
        phase: idx * 1.9,
        speed: 0.35 + (idx % 2) * 0.18,
    })
)

/** Four slow golden fireflies for the compact inner-page ground ridge. */
export const SHALLOW_FIREFLIES: readonly Firefly[] = Array.from(
    { length: SHALLOW_FIREFLY_COUNT },
    (_, idx) => ({
        u: 0.18 + idx * 0.21,
        v: 0.62 + (idx % 2) * 0.14,
        phase: idx * 1.7,
        speed: 0.36 + (idx % 2) * 0.16,
    })
)

export interface FireflyFrame {
    x: number
    y: number
    bright: boolean
    alpha: number
}

/** Position and pulse brightness of one valley firefly at `tSec` seconds. */
export function fireflyState(
    fly: Firefly,
    width: number,
    height: number,
    tSec: number,
    still: boolean
): FireflyFrame {
    const u = still
        ? fly.u
        : (((fly.u + Math.sin(tSec * fly.speed + fly.phase) * 0.035) % 1) + 1) %
          1
    const v = still
        ? fly.v
        : fly.v + Math.cos(tSec * fly.speed * 1.2 + fly.phase) * 0.03
    const bright = !still && Math.sin(tSec * 2.1 + fly.phase) > 0.35

    return {
        x: Math.round(u * width),
        y: Math.round(v * height),
        bright,
        alpha: bright ? 0.95 : 0.65,
    }
}
