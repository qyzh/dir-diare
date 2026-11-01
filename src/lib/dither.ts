/**
 * Ordered (Bayer) dithering of a radial light, shared by the home hero and
 * the share images so both draw the same lamplight.
 *
 * The light is built from stacked layers. Layer `k` inks the tile cells whose
 * threshold is below `k` and covers the region where the light is brighter
 * than `(k - 0.5) / 16`. Because each layer's cells include the previous
 * layer's, stacking them yields a true threshold dither in banded steps.
 */

/** 4×4 Bayer threshold matrix, row-major. */
const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

export const DITHER_LEVELS = BAYER_4.length

/** An SVG tile (4×4 cells, one unit each) inking every cell below `level`. */
export function bayerTileSvg(level: number, fill: string): string {
    const d = BAYER_4.map((threshold, i) =>
        threshold < level ? `M${i % 4} ${Math.floor(i / 4)}h1v1h-1z` : ''
    ).join('')
    return `<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" shape-rendering="crispEdges"><path fill="${fill}" d="${d}"/></svg>`
}

/** `bayerTileSvg` as a CSS `url()` value. */
export function bayerTileUrl(level: number, fill = 'white'): string {
    return `url("data:image/svg+xml,${encodeURIComponent(bayerTileSvg(level, fill))}")`
}

export interface DitherBand {
    level: number
    /** Fraction of the light's radius that this level still reaches. */
    extent: number
}

/**
 * The 16 bands of a light whose brightness falls off as `(1 - r) ** gamma`.
 * A higher gamma pulls the light into a tighter core with a longer, sparse tail.
 */
export function ditherBands(gamma = 1.6): DitherBand[] {
    return BAYER_4.map((_, i) => {
        const level = i + 1
        const threshold = (level - 0.5) / DITHER_LEVELS
        return { level, extent: 1 - threshold ** (1 / gamma) }
    })
}
