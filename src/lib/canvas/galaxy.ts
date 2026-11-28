import { mulberry32 } from './dot-field'

/**
 * Combined galaxy field for the home hero: a diagonal stippled Milky Way band,
 * a tilted logarithmic spiral galaxy anchored in the upper-right sky, crisp
 * 4-point pixel sparkles, and an occasional quiet shooting star.
 *
 * All brightness steps come from the active theme's 7-step ramp so switching
 * themes (including light paper mode) updates the scene cleanly.
 */

export const GALAXY_LEVELS = 7
export const GALAXY_TILT_RAD = (-24 * Math.PI) / 180
export const SPIRAL_ARMS = 5
export const SPIRAL_TILT = 0.54
export const SPIRAL_RADIUS_CSS = 54
export const SPIRAL_DOTS = 950
export const BAND_DENSITY = 0.014
export const MAX_BAND_DOTS = 1800
export const SPARKLE_COUNT = 4
export const METEOR_PERIOD_S = 11
export const METEOR_DURATION_S = 0.85

const SPARKLE_SLOTS: readonly [number, number][] = [
    [0.54, 0.15],
    [0.89, 0.17],
    [0.92, 0.56],
    [0.44, 0.22],
]

export interface GalaxyLayout {
    width: number
    height: number
    scale: number
    wide: boolean
    cx: number
    cy: number
    rc: number
    maxSpiralR: number
}

export interface GalaxyField {
    bandCount: number
    bx: Float32Array
    by: Float32Array
    bLevel: Uint8Array
    bDepth: Float32Array
    bPhase: Float32Array
    bAccent: Uint8Array
    spiralCount: number
    sr: Float32Array
    sth: Float32Array
    sLevel: Uint8Array
    sBig: Uint8Array
    sPhase: Float32Array
    sparkleCount: number
    kx: Float32Array
    ky: Float32Array
    kPhase: Float32Array
}

export interface GalaxyTokens {
    bg: string
    dim: string
    mid: string
    bright: string
    accentDim: string
    accent: string
    accentBright: string
}

export interface GalaxyPalette {
    ramp: string[]
    accent: string
    accentDim: string
    accentBright: string
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Computes canvas dimensions and column-anchored spiral coordinates so the
 * focal spiral rests in the upper-right negative space on every viewport.
 */
export function galaxyLayout(
    cssWidth: number,
    cssHeight: number,
    scale: number
): GalaxyLayout {
    const safeScale = Math.max(0.5, scale)
    const wide = cssWidth >= 600
    const width = Math.max(1, Math.floor(cssWidth / safeScale))
    const height = Math.max(1, Math.floor(cssHeight / safeScale))
    const cxCss = wide
        ? cssWidth / 2 + Math.min(cssWidth * 0.32, 235)
        : cssWidth * 0.78
    const cyCss = wide
        ? Math.min(cssHeight * 0.34, 86)
        : Math.min(cssHeight * 0.25, 62)

    return {
        width,
        height,
        scale: safeScale,
        wide,
        cx: cxCss / safeScale,
        cy: cyCss / safeScale,
        rc: (SPIRAL_RADIUS_CSS * 0.42) / safeScale,
        maxSpiralR: (SPIRAL_RADIUS_CSS * 1.48) / safeScale,
    }
}

/**
 * 0 in open sky, up to 1 over the lower-left reading area so foreground
 * typography remains legible in every theme.
 */
export function textZoneShade(u: number, v: number, wide: boolean): number {
    const across = wide ? clamp01((0.63 - u) / 0.14) : 1
    const down = clamp01((v - 0.34) / 0.16)
    return across * down
}

/** Angular speed (rad/s) for a spiral dot at radius `r`. */
export function orbitSpeed(rc: number, r: number): number {
    return 0.15 * Math.pow(rc / Math.max(r, rc * 0.35), 1.15)
}

/** Exponentially eases pointer parallax towards `target` without overshoot. */
export function easeParallax(
    current: number,
    target: number,
    dt: number
): number {
    return current + (target - current) * (1 - Math.exp(-dt * 4))
}

function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.trim().replace('#', '')
    const expanded =
        clean.length === 3
            ? clean
                  .split('')
                  .map((c) => c + c)
                  .join('')
            : clean
    const n = parseInt(expanded, 16)
    if (Number.isNaN(n)) return [21, 21, 21]
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mixHex(a: string, b: string, t: number): string {
    const [r1, g1, b1] = hexToRgb(a)
    const [r2, g2, b2] = hexToRgb(b)
    const r = Math.round(r1 + (r2 - r1) * t)
    const g = Math.round(g1 + (g2 - g1) * t)
    const bl = Math.round(b1 + (b2 - b1) * t)
    return `rgb(${r} ${g} ${bl})`
}

/** Builds the 7-step brightness ramp and accent tokens for `paintGalaxy`. */
export function buildGalaxyPalette(tokens: GalaxyTokens): GalaxyPalette {
    return {
        ramp: [
            tokens.bg,
            mixHex(tokens.bg, tokens.dim, 0.24),
            mixHex(tokens.bg, tokens.mid, 0.44),
            tokens.accentDim,
            tokens.accent,
            tokens.bright,
            tokens.accentBright,
        ],
        accent: tokens.accent,
        accentDim: tokens.accentDim,
        accentBright: tokens.accentBright,
    }
}

/** Generates deterministic Milky Way band dots, spiral dots, and sparkles. */
export function buildGalaxy(layout: GalaxyLayout, seed = 710): GalaxyField {
    const { width, height, cx, cy, rc, maxSpiralR } = layout
    const rand = mulberry32(seed)

    const bandCap = Math.min(
        MAX_BAND_DOTS,
        Math.floor(width * height * BAND_DENSITY)
    )
    const bx = new Float32Array(bandCap)
    const by = new Float32Array(bandCap)
    const bLevel = new Uint8Array(bandCap)
    const bDepth = new Float32Array(bandCap)
    const bPhase = new Float32Array(bandCap)
    const bAccent = new Uint8Array(bandCap)

    const cosT = Math.cos(GALAXY_TILT_RAD)
    const sinT = Math.sin(GALAXY_TILT_RAD)
    const diag = Math.hypot(width, height)
    let bandCount = 0

    for (let i = 0; i < bandCap; i++) {
        const along = (rand() - 0.5) * diag * 1.1
        const isDust = rand() < 0.76
        const perp = isDust
            ? (rand() + rand() + rand() - 1.5) * height * 0.24
            : (rand() - 0.5) * height * 0.95

        const x = width * 0.54 + along * cosT - perp * sinT
        const y = height * 0.46 + along * sinT + perp * cosT
        if (x < -4 || x > width + 4 || y < -4 || y > height + 4) continue

        // Attenuate Milky Way dust around the spiral core so the focal spiral reads cleanly.
        const distSpiral = Math.hypot(x - cx, y - cy)
        if (distSpiral < rc * 2.15 && rand() < 0.72) continue

        const bandRatio = Math.abs(perp) / Math.max(1, height * 0.28)
        const lvl = isDust
            ? Math.max(
                  1,
                  Math.min(4, Math.round(3.3 - bandRatio * 1.9 + rand() * 1.1))
              )
            : 1 + Math.floor(rand() * 2.4)

        bx[bandCount] = x
        by[bandCount] = y
        bLevel[bandCount] = lvl
        bDepth[bandCount] = 0.35 + rand() * 0.65
        bPhase[bandCount] = rand() * Math.PI * 2
        bAccent[bandCount] = isDust && rand() < 0.28 ? 1 : 0
        bandCount++
    }

    const sr = new Float32Array(SPIRAL_DOTS)
    const sth = new Float32Array(SPIRAL_DOTS)
    const sLevel = new Uint8Array(SPIRAL_DOTS)
    const sBig = new Uint8Array(SPIRAL_DOTS)
    const sPhase = new Float32Array(SPIRAL_DOTS)

    const expo = () => -Math.log(1 - Math.min(0.996, rand()))
    for (let i = 0; i < SPIRAL_DOTS; i++) {
        const r = Math.min(maxSpiralR, rc * (0.18 + expo() * 0.92))
        const arm = Math.floor(rand() * SPIRAL_ARMS)
        const wind = 2.05 * Math.log(Math.max(r, rc * 0.35) / (rc * 0.35))
        const scatter = (rand() + rand() - 1) * 0.34
        const near = Math.exp(-(r / (rc * 1.85)))

        sr[i] = r
        sth[i] = arm * ((Math.PI * 2) / SPIRAL_ARMS) + wind + scatter
        sLevel[i] = Math.max(
            1,
            Math.min(
                GALAXY_LEVELS - 1,
                Math.round(1.35 + near * 3.8 + rand() * 1.1)
            )
        )
        sBig[i] = near > 0.6 && rand() < 0.14 ? 2 : 1
        sPhase[i] = rand() * Math.PI * 2
    }

    const kx = new Float32Array(SPARKLE_COUNT)
    const ky = new Float32Array(SPARKLE_COUNT)
    const kPhase = new Float32Array(SPARKLE_COUNT)
    for (let i = 0; i < SPARKLE_COUNT; i++) {
        const [su, sv] = SPARKLE_SLOTS[i]
        kx[i] = width * su
        ky[i] = height * sv
        kPhase[i] = i * 1.4
    }

    return {
        bandCount,
        bx,
        by,
        bLevel,
        bDepth,
        bPhase,
        bAccent,
        spiralCount: SPIRAL_DOTS,
        sr,
        sth,
        sLevel,
        sBig,
        sPhase,
        sparkleCount: SPARKLE_COUNT,
        kx,
        ky,
        kPhase,
    }
}

/** Returns the head coordinates of the occasional meteor, or `null` when dormant. */
export function meteorState(
    t: number,
    width: number,
    height: number,
    still: boolean
): { x: number; y: number } | null {
    if (still) return null
    const cycle = ((t % METEOR_PERIOD_S) + METEOR_PERIOD_S) % METEOR_PERIOD_S
    if (cycle >= METEOR_DURATION_S) return null
    const p = cycle / METEOR_DURATION_S
    return {
        x: Math.round(width * 0.42 - p * width * 0.2),
        y: Math.round(height * 0.1 + p * height * 0.18),
    }
}

export interface GalaxyPaintInput {
    t: number
    still: boolean
    offset: { x: number; y: number }
}

/** Paints one frame of the galaxy field onto a cleared transparent canvas. */
export function paintGalaxy(
    ctx: Pick<CanvasRenderingContext2D, 'clearRect' | 'fillStyle' | 'fillRect'>,
    field: GalaxyField,
    layout: GalaxyLayout,
    palette: GalaxyPalette,
    input: GalaxyPaintInput
): void {
    const { width, height, wide, cx, cy, rc } = layout
    const { t, still, offset } = input
    const ox = still ? 0 : offset.x
    const oy = still ? 0 : offset.y

    ctx.clearRect(0, 0, width, height)

    for (let i = 0; i < field.bandCount; i++) {
        let lvl = field.bLevel[i]
        if (!still) {
            const tw = Math.sin(t * 1.25 + field.bPhase[i] * 2.5)
            if (tw > 0.92) lvl = Math.min(5, lvl + 1)
            else if (tw < -0.92) lvl = Math.max(1, lvl - 1)
        }
        const x = field.bx[i] + ox * field.bDepth[i]
        const y = field.by[i] + oy * field.bDepth[i]
        const shade = textZoneShade(x / width, y / height, wide)
        if (shade > 0) lvl = Math.max(0, lvl - Math.round(shade * 2.5))
        if (lvl <= 0) continue

        ctx.fillStyle =
            field.bAccent[i] && lvl >= 3 ? palette.accent : palette.ramp[lvl]
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
    }

    const cosR = Math.cos(GALAXY_TILT_RAD)
    const sinR = Math.sin(GALAXY_TILT_RAD)
    for (let i = 0; i < field.spiralCount; i++) {
        const r = field.sr[i]
        const a = still ? field.sth[i] : field.sth[i] + t * orbitSpeed(rc, r)
        const dx = r * Math.cos(a)
        const dy = r * Math.sin(a) * SPIRAL_TILT
        const x = cx + ox * 0.8 + dx * cosR - dy * sinR
        const y = cy + oy * 0.8 + dx * sinR + dy * cosR

        let lvl = field.sLevel[i]
        const shade = textZoneShade(x / width, y / height, wide)
        if (shade > 0) lvl = Math.max(0, lvl - Math.round(shade * 2.5))
        if (lvl <= 0) continue

        ctx.fillStyle = lvl >= 5 ? palette.accentBright : palette.ramp[lvl]
        const size = field.sBig[i]
        ctx.fillRect(Math.round(x), Math.round(y), size, size)
    }

    for (let i = 0; i < field.sparkleCount; i++) {
        const pulse = !still && Math.sin(t * 1.6 + field.kPhase[i]) > 0.72
        const sx = Math.round(field.kx[i] + ox * 0.5)
        const sy = Math.round(field.ky[i] + oy * 0.5)
        ctx.fillStyle = pulse ? palette.accentBright : palette.accent
        ctx.fillRect(sx, sy - 2, 1, 5)
        ctx.fillRect(sx - 2, sy, 5, 1)
    }

    const meteor = meteorState(t, width, height, still)
    if (meteor) {
        ctx.fillStyle = palette.accentBright
        ctx.fillRect(meteor.x, meteor.y, 2, 1)
        ctx.fillStyle = palette.accent
        ctx.fillRect(meteor.x + 2, meteor.y - 1, 3, 1)
        ctx.fillStyle = palette.accentDim
        ctx.fillRect(meteor.x + 5, meteor.y - 2, 2, 1)
    }
}
