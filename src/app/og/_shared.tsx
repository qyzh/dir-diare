import type { ReactNode } from 'react'
import { bayerTileSvg, ditherBands } from '@/lib/canvas/dither'
import {
    flameRole,
    NOZZLE,
    ROCKET,
    ROCKET_H,
    ROCKET_PAINT,
} from '@/lib/canvas/rocket-sprite'

/** Colors of the share images; mirrors the theme tokens in global.css. */
export const INK = {
    bg: '#151515',
    line: '#363636',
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
    style: 'normal'
}

const fontCache = new Map<string, Promise<ArrayBuffer | null>>()

/** A Google font as TrueType; null when it cannot be fetched. */
function loadGoogleFont(family: string): Promise<ArrayBuffer | null> {
    let pending = fontCache.get(family)
    if (!pending) {
        pending = (async () => {
            try {
                const css = await fetch(
                    `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}`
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
        pending.then((data) => data ?? fontCache.delete(family))
        fontCache.set(family, pending)
    }
    return pending
}

/**
 * Pixelify Sans, Courier Prime and Reenie Beanie, skipping any that fail.
 * Undefined when none load, so the image falls back to the renderer's
 * built-in font instead of failing (an empty list is an error).
 */
export async function loadImageFonts(): Promise<ImageFont[] | undefined> {
    const families = ['Pixelify Sans', 'Courier Prime', 'Reenie Beanie']
    const data = await Promise.all(families.map(loadGoogleFont))
    const fonts = families.flatMap((name, i) => {
        const font = data[i]
        return font
            ? [
                  {
                      name,
                      data: font,
                      weight: 400 as const,
                      style: 'normal' as const,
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

/** Palette roles used by the rocket sprite and flame, as share-image colors. */
const ROLE = {
    gold: INK.accent,
    dim: INK.accentDim,
    deep: INK.accentDeep,
    hot: INK.accentBright,
    bright: INK.bright,
    mid: INK.mid,
    faint: INK.dim,
    muted: INK.muted,
    main: INK.main,
} as const

/** Fixed noise per cell, so every image draws the same smoke and stars. */
function noise(a: number, b: number) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return n - Math.floor(n)
}

/** Graph paper: minor lines every cell, a heavier line every fourth. */
function gridTile(cell: number) {
    const size = cell * 4
    const minor = [1, 2, 3]
        .map((i) => `M${i * cell + 0.5} 0V${size}M0 ${i * cell + 0.5}H${size}`)
        .join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges"><path d="M0.5 0V${size}M0 0.5H${size}" stroke="${INK.line}" stroke-opacity="0.7"/><path d="${minor}" stroke="${INK.line}" stroke-opacity="0.28"/></svg>`
    return `url(data:image/svg+xml;base64,${btoa(svg)})`
}

interface LaunchBandProps {
    width: number
    height: number
    /** Center of the rocket, in image pixels from the left. */
    rocketX: number
    cell?: number
    /** Anything placed on the paper, such as the wordmark. */
    children?: ReactNode
}

/**
 * The rocket launchpad (the site's footer before the survey map) as a still
 * for share images: graph paper fading in
 * from above, the pixel rocket just lifting off its pad beside the tower,
 * flame and smoke spreading along the ground.
 */
export function LaunchBand({
    width,
    height,
    rocketX,
    cell = 12,
    children,
}: LaunchBandProps) {
    const rows = Math.floor(height / cell)
    const ground = rows - 5
    const lift = 3
    const rocketCol = Math.round(rocketX / cell) - NOZZLE
    const dockedTop = ground - 1 - ROCKET_H
    const top = dockedTop - lift
    const nozzle = rocketCol + NOZZLE
    const cells: { col: number; row: number; color: string }[] = []
    const put = (col: number, row: number, color: string) =>
        cells.push({ col, row, color })

    // Stars in the upper paper, clear of the rocket, tower and wordmark.
    for (let row = 4; row < ground - 6; row++)
        for (let col = 1; col < width / cell; col++) {
            if (noise(col, row) <= 0.985 || Math.abs(col - nozzle) <= 9)
                continue
            if (col * cell < 560 && row > ground - 15) continue
            put(col, row, noise(row, col) > 0.6 ? ROLE.faint : ROLE.muted)
        }

    // Dust below the horizon, as on the footer's ground.
    for (let row = ground + 1; row < rows; row++)
        for (let col = 0; col < width / cell; col++)
            if (noise(col + 17, row * 3) > 0.8) put(col, row, INK.line)

    const tower = rocketCol - 4
    for (let row = dockedTop + 2; row <= ground - 2; row++) {
        put(tower, row, ROLE.muted)
        put(tower + 2, row, ROLE.muted)
        if ((row - dockedTop) % 2 === 0) put(tower + 1, row, INK.line)
    }
    put(tower + 1, dockedTop + 1, ROLE.hot)

    // Flame from the nozzle down to the pad; the smoke carries on from there.
    const length = lift + 1
    for (let k = 0; k < length; k++) {
        const row = top + ROCKET_H + k
        put(nozzle, row, ROLE[flameRole(k, length, 0)])
        if (k < 4)
            for (const side of [-1, 1])
                if (noise(k, side + 5) > 0.3)
                    put(nozzle + side, row, ROLE[flameRole(k, length, side)])
    }

    // Smoke rolling out both ways along the pad, thinning with distance.
    for (let i = 0; i < 34; i++) {
        const side = i % 2 ? 1 : -1
        const d = 2 + Math.floor(noise(i, 9) * 15)
        const row = ground - 2 - Math.floor(noise(i, 4) * (d > 9 ? 3 : 2))
        const color =
            d < 5
                ? ROLE.main
                : d < 9
                  ? ROLE.mid
                  : d < 13
                    ? ROLE.faint
                    : ROLE.muted
        put(nozzle + side * d, row, color)
        if (d < 8) put(nozzle + side * (d + 1), row, color)
    }

    ROCKET.forEach((line, i) =>
        [...line].forEach((ch, j) => {
            if (ch === '.') return
            put(
                rocketCol + j,
                top + i,
                ROLE[ROCKET_PAINT[ch as keyof typeof ROCKET_PAINT]]
            )
        })
    )

    return (
        <div
            style={{
                position: 'absolute',
                left: 0,
                bottom: 0,
                width,
                height,
                display: 'flex',
                backgroundImage: gridTile(cell),
                backgroundSize: `${cell * 4}px ${cell * 4}px`,
                backgroundRepeat: 'repeat',
            }}
        >
            {/* The paper fades in from the page above it. */}
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width,
                    height: cell * 12,
                    backgroundImage: `linear-gradient(to bottom, ${INK.bg}, rgba(21, 21, 21, 0))`,
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: ground * cell + 1,
                    width,
                    height: cell - 1,
                    background: INK.line,
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: (rocketCol - 6) * cell + 1,
                    top: (ground - 1) * cell + 1,
                    width: (ROCKET[0].length + 12) * cell - 1,
                    height: cell - 1,
                    background: ROLE.muted,
                }}
            />
            {cells.map(({ col, row, color }, i) => (
                <div
                    key={i}
                    style={{
                        position: 'absolute',
                        left: col * cell + 1,
                        top: row * cell + 1,
                        width: cell - 1,
                        height: cell - 1,
                        background: color,
                    }}
                />
            ))}
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    bottom: (rows - ground) * cell,
                    width,
                    display: 'flex',
                }}
            >
                {children}
            </div>
        </div>
    )
}
