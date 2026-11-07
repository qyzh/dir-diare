import {
    coverRadius,
    pickSwapStyle,
    tileProgress,
    type SwapStyle,
} from '@/lib/shared/theme-swap'

export type SwapOrigin = { x: number; y: number }

const CIRCLE_MS = 620
const TILES_MS = 760
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
/** Tile edge in CSS px, the size of the hero's graph-paper cell. */
const CELL = 32
const TILE_FRAMES = 16

type ViewTransitionDocument = Document & {
    startViewTransition?: (update: () => void) => {
        ready: Promise<void>
        finished: Promise<void>
    }
}

/**
 * Runs `apply` (which must switch the theme on <html> synchronously) inside a
 * view transition, and reveals the new theme over a snapshot of the old one
 * with a randomly chosen style. Without view transitions, or with reduced
 * motion, the theme simply switches.
 */
export async function swapTheme(
    apply: () => void,
    origin: SwapOrigin,
    style: SwapStyle = pickSwapStyle(Math.random())
): Promise<void> {
    const doc = document as ViewTransitionDocument
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!doc.startViewTransition || reduce.matches) {
        apply()
        return
    }

    const root = document.documentElement
    const w = window.innerWidth
    const h = window.innerHeight
    const masks = style === 'tiles' ? tileMasks(origin, w, h) : []

    root.dataset.themeSwap = style
    const transition = doc.startViewTransition(apply)
    try {
        await transition.ready
        const pseudoElement = '::view-transition-new(root)'
        if (style === 'circle') {
            const at = `at ${origin.x}px ${origin.y}px`
            const r = coverRadius(origin.x, origin.y, w, h)
            root.animate(
                { clipPath: [`circle(0px ${at})`, `circle(${r}px ${at})`] },
                { duration: CIRCLE_MS, easing: EASE_OUT, pseudoElement }
            )
        } else {
            root.animate(
                { maskImage: masks.map((url) => `url("${url}")`) },
                { duration: TILES_MS, easing: 'linear', pseudoElement }
            )
        }
        await transition.finished
    } catch {
        // A skipped transition still applied the theme; nothing to undo.
    } finally {
        delete root.dataset.themeSwap
    }
}

/**
 * Mask frames for the tile wave: square tiles grow from their centres,
 * nearest the origin first, until they cover the page. Each frame is an SVG
 * path, which costs no image encoding and stays crisp at any pixel ratio.
 */
function tileMasks(origin: SwapOrigin, w: number, h: number): string[] {
    const cols = Math.ceil(w / CELL)
    const rows = Math.ceil(h / CELL)
    const reach = coverRadius(origin.x, origin.y, w, h)
    const frames: string[] = []
    for (let f = 0; f <= TILE_FRAMES; f++) {
        const p = f / TILE_FRAMES
        let d = ''
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const cx = (col + 0.5) * CELL
                const cy = (row + 0.5) * CELL
                const far = Math.hypot(cx - origin.x, cy - origin.y) / reach
                const size = Math.round(CELL * tileProgress(p, far))
                if (size <= 0) continue
                const x = Math.round(cx - size / 2)
                const y = Math.round(cy - size / 2)
                d += `M${x} ${y}h${size}v${size}h${-size}z`
            }
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges"><path d="${d}"/></svg>`
        frames.push(`data:image/svg+xml,${encodeURIComponent(svg)}`)
    }
    return frames
}
