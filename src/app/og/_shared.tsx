import type { ReactNode } from 'react'
import { bayerTileSvg, ditherBands } from '@/lib/canvas/dither'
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
