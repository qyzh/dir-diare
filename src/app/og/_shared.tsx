import type { ReactNode } from 'react'
import { bayerTileSvg, ditherBands } from '@/lib/canvas/dither'
import {
    buildTerrainDots,
    dotStyle,
    hash,
    pinSpots,
    type Tone,
} from '@/lib/canvas/survey-terrain'
import { SHARE_HOST } from '@/lib/shared/constants'

/** Colors of the share images; mirrors the theme tokens in global.css. */
export const INK = {
    bg: '#151515',
    card: '#1e1e1e',
    line: '#363636',
    lineStrong: '#555555',
    muted: '#6e6b67',
    dim: '#8c8984',
    mid: '#aaa7a2',
    main: '#cdcac5',
    bright: '#ebe7e2',
    accent: '#c4aa7e',
    accentDeep: '#675941',
    accentDim: '#917d5a',
    accentBright: '#e6cea5',
} as const

export const FONT = {
    pixel: '"Pixelify Sans"',
    body: '"Courier Prime"',
    hand: '"Reenie Beanie"',
} as const

type ImageFont = {
    name: string
    data: ArrayBuffer
    weight: 400
    style: 'normal' | 'italic'
}

const fontCache = new Map<string, Promise<ArrayBuffer | null>>()

/** A Google font as TrueType; null when it cannot be fetched. */
function loadGoogleFont(
    family: string,
    italic = false
): Promise<ArrayBuffer | null> {
    const query = `${family.replace(/ /g, '+')}${italic ? ':ital@1' : ''}`
    let pending = fontCache.get(query)
    if (!pending) {
        pending = (async () => {
            try {
                const css = await fetch(
                    `https://fonts.googleapis.com/css2?family=${query}`
                ).then((r) => (r.ok ? r.text() : ''))
                const url = css.match(
                    /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/
                )?.[1]
                if (!url) return null
                const res = await fetch(url)
                return res.ok ? await res.arrayBuffer() : null
            } catch {
                return null
            }
        })()
        // A failed fetch should be retried by the next request.
        pending.then((data) => data ?? fontCache.delete(query))
        fontCache.set(query, pending)
    }
    return pending
}

const IMAGE_FONTS = [
    { name: 'Pixelify Sans', italic: false },
    { name: 'Courier Prime', italic: false },
    { name: 'Courier Prime', italic: true },
    { name: 'Reenie Beanie', italic: false },
] as const

/**
 * Pixelify Sans, Courier Prime (upright and italic) and Reenie Beanie,
 * skipping any that fail. Undefined when none load, so the image falls back
 * to the renderer's built-in font instead of failing (an empty list is an
 * error).
 */
export async function loadImageFonts(): Promise<ImageFont[] | undefined> {
    const data = await Promise.all(
        IMAGE_FONTS.map(({ name, italic }) => loadGoogleFont(name, italic))
    )
    const fonts = IMAGE_FONTS.flatMap(({ name, italic }, i) => {
        const font = data[i]
        return font
            ? [
                  {
                      name,
                      data: font,
                      weight: 400 as const,
                      style: italic ? ('italic' as const) : ('normal' as const),
                  },
              ]
            : []
    })
    return fonts.length ? fonts : undefined
}

function tileImage(level: number, fill: string) {
    const svg = bayerTileSvg(level, fill)
    return `url(data:image/svg+xml;base64,${btoa(svg)})`
}

interface DitherLightProps {
    /** Center of the light, in image pixels. */
    x: number
    y: number
    /** Horizontal and vertical radius, in image pixels. */
    rx: number
    ry: number
    color: string
    /** Size of one dither cell, in image pixels. */
    cell?: number
    gamma?: number
}

/**
 * The dithered lamplight for share images: one ellipse per Bayer band,
 * snapped to the tile grid so every band's cells line up.
 */
export function DitherLight({
    x,
    y,
    rx,
    ry,
    color,
    cell = 6,
    gamma = 1.6,
}: DitherLightProps) {
    const tile = cell * 4
    const snap = (n: number) => Math.round(n / tile) * tile
    return (
        <div
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
            }}
        >
            {ditherBands(gamma).map(({ level, extent }) => {
                const left = snap(x - rx * extent)
                const top = snap(y - ry * extent)
                const width = Math.max(tile, snap(2 * rx * extent))
                const height = Math.max(tile, snap(2 * ry * extent))
                return (
                    <div
                        key={level}
                        style={{
                            position: 'absolute',
                            left,
                            top,
                            width,
                            height,
                            borderRadius: '50%',
                            backgroundImage: tileImage(level, color),
                            backgroundSize: `${tile}px ${tile}px`,
                            backgroundRepeat: 'repeat',
                        }}
                    />
                )
            })}
        </div>
    )
}

/** An SVG document as a data URL, for an `<img>` or a CSS `url()`. */
export function svgDataUrl(svg: string) {
    return `data:image/svg+xml;base64,${btoa(svg)}`
}

/** Graph paper: one line weight, a square every `cell` px. */
export function gridTile(cell: number, opacity = 1) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${cell}" shape-rendering="crispEdges"><path d="M0.5 0V${cell}M0 0.5H${cell}" stroke="${INK.line}" stroke-opacity="${opacity}"/></svg>`
    return `url(${svgDataUrl(svg)})`
}

/** Crisp 4-point pixel star; avoids Unicode glyphs missing from bundled fonts. */
export function PixelStar({
    size = 16,
    color = INK.accent,
}: {
    size?: number
    color?: string
}) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><path fill="${color}" d="M3 0h2v8H3zM0 3h8v2H0z"/></svg>`
    return (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img src={svgDataUrl(svg)} width={size} height={size} />
    )
}

/** Four crisp corner brackets framing a share image. */
export function CornerBrackets({
    width,
    height,
    inset = 48,
    len = 34,
    stroke = 3,
    color = INK.accentDim,
}: {
    width: number
    height: number
    inset?: number
    len?: number
    stroke?: number
    color?: string
}) {
    const d = [
        `M${inset} ${inset + len}V${inset}H${inset + len}`,
        `M${width - inset - len} ${inset}H${width - inset}V${inset + len}`,
        `M${inset} ${height - inset - len}V${height - inset}H${inset + len}`,
        `M${width - inset - len} ${height - inset}H${width - inset}V${height - inset - len}`,
    ].join(' ')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" shape-rendering="crispEdges"><path d="${d}" fill="none" stroke="${color}" stroke-width="${stroke}"/></svg>`
    return (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img
            src={svgDataUrl(svg)}
            width={width}
            height={height}
            style={{ position: 'absolute', top: 0, left: 0 }}
        />
    )
}

export interface ClearRect {
    x1: number
    y1: number
    x2: number
    y2: number
}

const starfieldCache = new Map<string, string>()

/** Deterministic stippled starfield, thinned inside `clearRect` for readability. */
export function Starfield({
    width,
    height,
    clearRect,
}: {
    width: number
    height: number
    clearRect?: ClearRect
}) {
    const key = `${width}x${height}|${clearRect ? `${clearRect.x1},${clearRect.y1},${clearRect.x2},${clearRect.y2}` : ''}`
    let url = starfieldCache.get(key)
    if (!url) {
        const dots: string[] = []
        for (let i = 0; i < 160; i++) {
            const x = Math.round(hash(i, 11) * width)
            const y = Math.round(hash(i, 23) * height)
            if (
                clearRect &&
                x > clearRect.x1 &&
                x < clearRect.x2 &&
                y > clearRect.y1 &&
                y < clearRect.y2
            ) {
                if (hash(i, 37) < 0.88) continue
            }
            const big = hash(i, 41) > 0.85
            const gold = hash(i, 53) > 0.78
            const fill = gold ? INK.accent : INK.mid
            const op = (0.25 + hash(i, 67) * 0.6).toFixed(2)
            if (big && gold) {
                dots.push(
                    `<path fill="${fill}" fill-opacity="${op}" d="M${x - 1} ${y - 4}h2v8h-2zM${x - 4} ${y - 1}h8v2h-8z"/>`
                )
            } else {
                const s = big ? 3 : 2
                dots.push(
                    `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" fill-opacity="${op}"/>`
                )
            }
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" shape-rendering="crispEdges">${dots.join('')}</svg>`
        url = svgDataUrl(svg)
        starfieldCache.set(key, url)
    }
    return (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img
            src={url}
            width={width}
            height={height}
            style={{ position: 'absolute', top: 0, left: 0 }}
        />
    )
}

const TONE_INK: Record<Tone, string> = {
    dot: INK.main,
    ridge: INK.bright,
    contour: INK.accent,
    haze: INK.mid,
}

/**
 * Seven pins, as on the footer's map. The shared entry is the fifth and
 * the tallest; the others stand for its neighbours and stay grey.
 */
const PIN_WORDS = [3, 5, 2, 4, 9, 3, 4]
const PICKED = 4

export interface SurveyLandOptions {
    width: number
    height: number
    landScale: number
    pinLift?: number
    contourBoost?: number
    poolScale?: number
    reticle?: boolean
    showPins?: boolean
}

export interface SurveyLandResult {
    svg: string
    width: number
    height: number
    pin: { x: number; top: number; foot: number }
}

const landCache = new Map<string, SurveyLandResult>()

/**
 * The footer's survey land rendered as a single crisp SVG, memoized per option
 * set so edge requests reuse the terrain paths.
 */
export function buildSurveyLandSvg({
    width,
    height,
    landScale,
    pinLift = 44,
    contourBoost = 1.4,
    poolScale = 1.3,
    reticle = true,
    showPins = true,
}: SurveyLandOptions): SurveyLandResult {
    const key = `${width}x${height}@${landScale}|${pinLift}|${contourBoost}|${poolScale}|${reticle}|${showPins}`
    const cached = landCache.get(key)
    if (cached) return cached

    const landW = width / landScale
    const landH = height / landScale
    const dots = buildTerrainDots(landW, landH)
    const paths = new Map<number, string[]>()
    for (let i = 0; i < dots.count; i++) {
        const list = paths.get(dots.style[i]) ?? []
        const size = dotStyle(dots.style[i]).size
        list.push(
            `M${Math.round(dots.x[i])} ${Math.round(dots.y[i])}h${size}v${size}h-${size}z`
        )
        paths.set(dots.style[i], list)
    }
    const dotPaths = [...paths]
        .map(([style, list]) => {
            const look = dotStyle(style)
            const alpha =
                look.tone === 'contour'
                    ? Math.min(1, look.alpha * contourBoost)
                    : look.alpha
            return `<path fill="${TONE_INK[look.tone]}" fill-opacity="${alpha.toFixed(2)}" d="${list.join('')}"/>`
        })
        .join('')

    const spots = pinSpots(PIN_WORDS, landW, landH)
    const picked = spots[PICKED]
    const px = Math.round(picked.x)
    const foot = Math.round(picked.y)
    const top = Math.max(4, Math.round(picked.y - picked.height - pinLift))

    let pinsSvg = ''
    if (showPins) {
        const otherPins = spots
            .map((spot, i) => {
                if (i === PICKED) return ''
                const x = Math.round(spot.x)
                const t = Math.round(spot.y - spot.height)
                return `<path fill="${INK.dim}" fill-opacity="0.8" d="M${x} ${t}h1v${Math.round(spot.height)}h-1z"/><path fill="${INK.mid}" d="M${x - 1} ${t - 1}h3v3h-3z"/>`
            })
            .join('')

        const glow = (id: string, level: number, color: string) =>
            `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="scale(2.4)">${bayerTileSvg(level, color).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</pattern>`

        const reticleSvg = reticle
            ? `<path fill="none" stroke="${INK.accent}" stroke-opacity="0.65" stroke-width="1" d="M${px - 16} ${top}h6M${px + 11} ${top}h6M${px} ${top - 16}v6M${px} ${top + 11}v6"/><rect x="${px - 10}" y="${top - 10}" width="21" height="21" fill="none" stroke="${INK.accent}" stroke-opacity="0.45" stroke-width="1"/>`
            : ''

        pinsSvg = `${otherPins}<defs>${glow('pool', 4, INK.accentDim)}${glow('core', 8, INK.accent)}</defs>
<ellipse cx="${px}" cy="${foot}" rx="${Math.round(46 * poolScale)}" ry="${Math.round(13 * poolScale)}" fill="url(#pool)"/>
<ellipse cx="${px}" cy="${foot}" rx="${Math.round(18 * poolScale)}" ry="${Math.round(5.5 * poolScale)}" fill="url(#core)"/>
${reticleSvg}
<path fill="${INK.accent}" d="M${px} ${top}h1v${foot - top}h-1z"/>
<path fill="${INK.accentBright}" d="M${px - 2} ${top - 2}h5v5h-5z"/>`
    }

    const outW = Math.round(landW * landScale)
    const outH = Math.round(landH * landScale)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}" viewBox="0 0 ${landW} ${landH}" shape-rendering="crispEdges">${dotPaths}${pinsSvg}</svg>`
    const result: SurveyLandResult = {
        svg: svgDataUrl(svg),
        width: outW,
        height: outH,
        pin: {
            x: (px + 0.5) * landScale,
            top: (top - 2) * landScale,
            foot: foot * landScale,
        },
    }
    landCache.set(key, result)
    return result
}

/** Story size: a phone screen, 9:16. */
export const STORY = { width: 1080, height: 1920, pad: 96 } as const

/** The whole story image: the page's background and body face. */
export function StoryFrame({ children }: { children: ReactNode }) {
    return (
        <div
            style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                display: 'flex',
                background: INK.bg,
                fontFamily: FONT.body,
                color: INK.main,
            }}
        >
            {children}
        </div>
    )
}

/** The "dir—diare" wordmark in the pixel face, its dash in gold. */
export function Wordmark({ size = 52 }: { size?: number }) {
    return (
        <span
            style={{
                display: 'flex',
                color: INK.bright,
                fontFamily: FONT.pixel,
                fontSize: size,
                lineHeight: 1,
            }}
        >
            dir<span style={{ color: INK.accent }}>—</span>diare
        </span>
    )
}

/** Wordmark over the site's host, in the bottom left corner of a story. */
export function Signature() {
    return (
        <div
            style={{
                position: 'absolute',
                left: STORY.pad,
                bottom: STORY.pad,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
            }}
        >
            <Wordmark />
            <span style={{ color: INK.dim, fontSize: 28 }}>{SHARE_HOST}</span>
        </div>
    )
}
