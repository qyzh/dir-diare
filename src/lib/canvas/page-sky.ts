import { mulberry32 } from './dot-field'
import { GALAXY_LEVELS, type GalaxyPalette } from './galaxy'

/**
 * Shallow night-sky backdrop and per-section stippled celestial marks for
 * `PageHeader` (Journal moon, Projects ringed planet, Gallery star cluster,
 * Quotes constellation, Songs pulsar, About Polaris, or starfield-only).
 */

export type CelestialMark =
    | 'moon'
    | 'planet'
    | 'cluster'
    | 'constellation'
    | 'pulsar'
    | 'polaris'
    | 'none'

export const CELESTIAL_MARKS: readonly CelestialMark[] = [
    'moon',
    'planet',
    'cluster',
    'constellation',
    'pulsar',
    'polaris',
    'none',
]

export interface PageSkyLayout {
    width: number
    height: number
    scale: number
    wide: boolean
    cx: number
    cy: number
    rBase: number
}

export interface ConstellationNode {
    x: number
    y: number
    phase: number
}

export interface PageSkyField {
    mark: CelestialMark
    starCount: number
    sx: Float32Array
    sy: Float32Array
    sLevel: Uint8Array
    sAccent: Uint8Array
    sPhase: Float32Array
    markCount: number
    mx: Float32Array
    my: Float32Array
    mLevel: Uint8Array
    mBig: Uint8Array
    mPhase: Float32Array
    constellation: {
        pts: ConstellationNode[]
        edges: readonly (readonly [number, number])[]
    } | null
}

const CONSTELLATION_OFFSETS: readonly (readonly [number, number])[] = [
    [-1.35, 0.25],
    [-0.65, -0.45],
    [0.05, 0.1],
    [0.85, -0.55],
    [1.3, 0.35],
    [0.35, 0.78],
]

const CONSTELLATION_EDGES: readonly (readonly [number, number])[] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [2, 5],
]

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

function defaultSeed(mark: CelestialMark): number {
    let sum = 0
    for (let i = 0; i < mark.length; i++) sum += mark.charCodeAt(i)
    return (sum * 131 + 37) >>> 0
}

/**
 * Computes canvas dimensions and column-anchored upper-right center for a
 * `PageHeader` sky canvas.
 */
export function pageSkyLayout(
    cssWidth: number,
    cssHeight: number,
    scale: number
): PageSkyLayout {
    const safeScale = Math.max(0.5, scale)
    const wide = cssWidth >= 600
    const width = Math.max(1, Math.floor(cssWidth / safeScale))
    const height = Math.max(1, Math.floor(cssHeight / safeScale))
    const cxCss = wide
        ? cssWidth / 2 + Math.min(cssWidth * 0.32, 300)
        : cssWidth * 0.84
    const cyCss = wide
        ? Math.min(cssHeight * 0.32, 54)
        : Math.min(cssHeight * 0.27, 42)

    return {
        width,
        height,
        scale: safeScale,
        wide,
        cx: cxCss / safeScale,
        cy: cyCss / safeScale,
        rBase: (wide ? 24 : 18) / safeScale,
    }
}

/**
 * 0 in open upper-right sky, up to 1 over the lower-left title & summary so
 * foreground text stays readable in every theme.
 */
export function pageSkyTextShade(u: number, v: number, wide: boolean): number {
    const across = wide ? clamp01((0.64 - u) / 0.14) : 1
    const down = clamp01((v - 0.34) / 0.18)
    return across * down
}

/** Generates deterministic background stars and the requested celestial mark. */
export function buildPageSky(
    layout: PageSkyLayout,
    mark: CelestialMark,
    seed = defaultSeed(mark)
): PageSkyField {
    const { width, height, cx, cy, rBase } = layout
    const rand = mulberry32(seed)

    const starCount = Math.min(600, Math.floor(width * height * 0.0045))
    const sx = new Float32Array(starCount)
    const sy = new Float32Array(starCount)
    const sLevel = new Uint8Array(starCount)
    const sAccent = new Uint8Array(starCount)
    const sPhase = new Float32Array(starCount)

    for (let i = 0; i < starCount; i++) {
        sx[i] = rand() * width
        sy[i] = rand() * height * 0.88
        sLevel[i] = 1 + Math.floor(rand() * 3.5)
        sAccent[i] = rand() < 0.25 ? 1 : 0
        sPhase[i] = rand() * Math.PI * 2
    }

    const markDots: {
        x: number
        y: number
        lvl: number
        big: number
        phase: number
    }[] = []
    let constellation: PageSkyField['constellation'] = null

    if (mark === 'moon') {
        for (let i = 0; i < 240; i++) {
            const a = rand() * Math.PI * 2
            const rr = Math.sqrt(rand()) * rBase * 1.15
            const px = cx + Math.cos(a) * rr
            const py = cy + Math.sin(a) * rr
            const cutD = Math.hypot(
                px - (cx + rBase * 0.48),
                py - (cy - rBase * 0.2)
            )
            if (cutD < rBase * 0.92) continue
            const edge = 1 - Math.abs(rr / (rBase * 1.15) - 0.72)
            markDots.push({
                x: px,
                y: py,
                lvl: Math.max(
                    3,
                    Math.min(
                        GALAXY_LEVELS - 1,
                        Math.round(3 + edge * 2.8 + rand())
                    )
                ),
                big: rand() < 0.12 ? 2 : 1,
                phase: rand() * Math.PI * 2,
            })
        }
    } else if (mark === 'planet') {
        for (let i = 0; i < 150; i++) {
            const a = rand() * Math.PI * 2
            const rr = Math.sqrt(rand()) * rBase * 0.65
            const x = cx + Math.cos(a) * rr
            const y = cy + Math.sin(a) * rr
            const lit =
                1 -
                Math.hypot(x - (cx - rBase * 0.25), y - (cy - rBase * 0.25)) /
                    (rBase * 1.4)
            markDots.push({
                x,
                y,
                lvl: Math.max(
                    2,
                    Math.min(GALAXY_LEVELS - 1, Math.round(2.4 + lit * 3.4))
                ),
                big: 1,
                phase: rand() * Math.PI * 2,
            })
        }
        const tilt = -0.38
        const cosR = Math.cos(tilt)
        const sinR = Math.sin(tilt)
        for (let i = 0; i < 170; i++) {
            const a = rand() * Math.PI * 2
            const rr = rBase * (1.05 + rand() * 0.48)
            const dx = Math.cos(a) * rr
            const dy = Math.sin(a) * rr * 0.34
            const x = cx + dx * cosR - dy * sinR
            const y = cy + dx * sinR + dy * cosR
            if (Math.sin(a) < 0 && Math.hypot(x - cx, y - cy) < rBase * 0.66)
                continue
            markDots.push({
                x,
                y,
                lvl: Math.sin(a) > 0 ? 5 : 3,
                big: rand() < 0.1 ? 2 : 1,
                phase: rand() * Math.PI * 2,
            })
        }
    } else if (mark === 'cluster') {
        for (let i = 0; i < 220; i++) {
            const a = rand() * Math.PI * 2
            const rr = rand() ** 1.35 * rBase * 1.45
            const near = Math.exp(-(rr / (rBase * 0.75)))
            markDots.push({
                x: cx + Math.cos(a) * rr * 1.2,
                y: cy + Math.sin(a) * rr * 0.85,
                lvl: Math.max(
                    2,
                    Math.min(
                        GALAXY_LEVELS - 1,
                        Math.round(2 + near * 3.8 + rand())
                    )
                ),
                big: near > 0.65 && rand() < 0.16 ? 2 : 1,
                phase: rand() * Math.PI * 2,
            })
        }
    } else if (mark === 'constellation') {
        const pts = CONSTELLATION_OFFSETS.map(([dx, dy]) => ({
            x: cx + dx * rBase,
            y: cy + dy * rBase,
            phase: rand() * Math.PI * 2,
        }))
        constellation = { pts, edges: CONSTELLATION_EDGES }
    } else if (mark === 'polaris') {
        for (let i = 0; i < 110; i++) {
            const a = rand() * Math.PI * 2
            const rr = rand() ** 1.4 * rBase * 1.25
            markDots.push({
                x: cx + Math.cos(a) * rr,
                y: cy + Math.sin(a) * rr,
                lvl: Math.max(
                    2,
                    Math.min(5, Math.round(4.6 - (rr / rBase) * 2.2))
                ),
                big: 1,
                phase: rand() * Math.PI * 2,
            })
        }
    }

    const markCount = markDots.length
    const mx = new Float32Array(markCount)
    const my = new Float32Array(markCount)
    const mLevel = new Uint8Array(markCount)
    const mBig = new Uint8Array(markCount)
    const mPhase = new Float32Array(markCount)

    for (let i = 0; i < markCount; i++) {
        mx[i] = markDots[i].x
        my[i] = markDots[i].y
        mLevel[i] = markDots[i].lvl
        mBig[i] = markDots[i].big
        mPhase[i] = markDots[i].phase
    }

    return {
        mark,
        starCount,
        sx,
        sy,
        sLevel,
        sAccent,
        sPhase,
        markCount,
        mx,
        my,
        mLevel,
        mBig,
        mPhase,
        constellation,
    }
}

export type PageSkyContext = Pick<
    CanvasRenderingContext2D,
    | 'clearRect'
    | 'fillStyle'
    | 'fillRect'
    | 'strokeStyle'
    | 'lineWidth'
    | 'setLineDash'
    | 'beginPath'
    | 'moveTo'
    | 'lineTo'
    | 'stroke'
>

/** Paints one transparent frame of the header night sky and celestial mark. */
export function paintPageSky(
    ctx: PageSkyContext,
    field: PageSkyField,
    layout: PageSkyLayout,
    palette: GalaxyPalette,
    input: { t: number; still: boolean }
): void {
    const { width, height, wide, cx, cy, rBase } = layout
    const { t, still } = input

    ctx.clearRect(0, 0, width, height)

    for (let i = 0; i < field.starCount; i++) {
        let lvl = field.sLevel[i]
        if (!still && Math.sin(t * 1.3 + field.sPhase[i] * 2.4) > 0.9) {
            lvl = Math.min(GALAXY_LEVELS - 1, lvl + 1)
        }
        const shade = pageSkyTextShade(
            field.sx[i] / width,
            field.sy[i] / height,
            wide
        )
        if (shade > 0) lvl = Math.max(0, lvl - Math.round(shade * 2))
        if (lvl <= 0) continue

        ctx.fillStyle =
            field.sAccent[i] && lvl >= 3 ? palette.accent : palette.ramp[lvl]
        ctx.fillRect(Math.round(field.sx[i]), Math.round(field.sy[i]), 1, 1)
    }

    for (let i = 0; i < field.markCount; i++) {
        let lvl = field.mLevel[i]
        if (!still && Math.sin(t * 1.5 + field.mPhase[i] * 3) > 0.92) {
            lvl = Math.min(GALAXY_LEVELS - 1, lvl + 1)
        }
        const size = field.mBig[i]
        ctx.fillStyle = lvl >= 5 ? palette.accentBright : palette.ramp[lvl]
        ctx.fillRect(
            Math.round(field.mx[i]),
            Math.round(field.my[i]),
            size,
            size
        )
    }

    if (field.constellation) {
        const { pts, edges } = field.constellation
        ctx.strokeStyle = palette.accentDim
        ctx.lineWidth = 0.75
        ctx.setLineDash([2, 2])
        for (const [a, b] of edges) {
            ctx.beginPath()
            ctx.moveTo(pts[a].x, pts[a].y)
            ctx.lineTo(pts[b].x, pts[b].y)
            ctx.stroke()
        }
        ctx.setLineDash([])
        for (const pt of pts) {
            const hot = !still && Math.sin(t * 1.8 + pt.phase) > 0.5
            ctx.fillStyle = hot ? palette.accentBright : palette.accent
            ctx.fillRect(Math.round(pt.x) - 1, Math.round(pt.y) - 1, 2, 2)
        }
    }

    if (field.mark === 'polaris') {
        const pulse = still ? 0 : Math.round((Math.sin(t * 1.8) + 1) * 1.5)
        const arm = Math.round(rBase * 0.95) + pulse
        const rx = Math.round(cx)
        const ry = Math.round(cy)
        ctx.fillStyle = palette.accentBright
        ctx.fillRect(rx, ry - arm, 1, arm * 2 + 1)
        ctx.fillRect(rx - arm, ry, arm * 2 + 1, 1)
        ctx.fillStyle = palette.accent
        ctx.fillRect(rx - 1, ry - 1, 3, 3)
    } else if (field.mark === 'pulsar') {
        const rings = [0.42, 0.78, 1.15]
        rings.forEach((mult, idx) => {
            const phaseShift = still ? 0 : ((t * 0.28 + idx * 0.33) % 1) * 0.35
            const rr = rBase * (mult + phaseShift)
            const dotsInRing = 20 + idx * 12
            const lvl = idx === 0 ? 6 : idx === 1 ? 4 : 3
            ctx.fillStyle = palette.ramp[lvl]
            for (let k = 0; k < dotsInRing; k++) {
                const a = (k / dotsInRing) * Math.PI * 2
                ctx.fillRect(
                    Math.round(cx + Math.cos(a) * rr),
                    Math.round(cy + Math.sin(a) * rr * 0.75),
                    1,
                    1
                )
            }
        })
        ctx.fillStyle = palette.accentBright
        ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3)
    }
}
