/**
 * Behavior of the home hero's graph-paper canvas: ink that dries through
 * palette steps, ripples, and walking the cells between two pointer
 * positions. Pure logic, no DOM, except for `fitCanvas`, which the footer's
 * survey canvas also uses.
 */

export interface Cell {
    col: number
    row: number
}

interface Ink {
    strength: number
    born: number
    life: number
}

/** Strength left in ink at `now`; zero once it has dried. */
function inkLeft(ink: Ink, now: number): number {
    const t = (now - ink.born) / ink.life
    return t >= 1 ? 0 : ink.strength * (1 - Math.max(0, t)) ** 1.2
}

/**
 * Which of four palette steps (0 deepest … 3 brightest) ink of remaining
 * strength `left` shows, or -1 once it no longer shows. Ink therefore dries
 * hot → bright → dim → deep → gone, in visible steps rather than by opacity.
 */
export function inkShade(left: number): number {
    return Math.min(3, Math.floor(left * 4.6) - 1)
}

/** Ink keyed by cell index. New ink only replaces weaker ink that is left. */
export class InkLayer {
    private cells = new Map<number, Ink>()

    get size() {
        return this.cells.size
    }

    add(key: number, strength: number, life: number, now: number) {
        const prev = this.cells.get(key)
        if (!prev || inkLeft(prev, now) < strength)
            this.cells.set(key, { strength, born: now, life })
    }

    clear() {
        this.cells.clear()
    }

    /** Calls `paint` for every cell still showing; forgets dried cells. */
    paint(now: number, paint: (key: number, shade: number) => void) {
        for (const [key, ink] of this.cells) {
            const left = inkLeft(ink, now)
            if (left <= 0) {
                this.cells.delete(key)
                continue
            }
            const shade = inkShade(left)
            if (shade >= 0) paint(key, shade)
        }
    }
}

/** The cells at Manhattan distance `ring` from a center (a diamond). */
export function diamondRing(col: number, row: number, ring: number): Cell[] {
    if (ring <= 0) return [{ col, row }]
    const cells: Cell[] = []
    for (let d = 0; d < ring; d++) {
        cells.push(
            { col: col + d, row: row - ring + d },
            { col: col + ring - d, row: row + d },
            { col: col - d, row: row + ring - d },
            { col: col - ring + d, row: row - d }
        )
    }
    return cells
}

interface Ripple extends Cell {
    born: number
    emitted: number
}

/** Diamond ripples that send out one ring of ink per `stepMs`. */
export class Ripples {
    private active: Ripple[] = []

    constructor(
        private rings: number,
        private stepMs: number
    ) {}

    get size() {
        return this.active.length
    }

    add(at: Cell, now: number) {
        this.active.push({ ...at, born: now, emitted: 0 })
    }

    clear() {
        this.active.length = 0
    }

    /** Reports each ring cell that is due, with a strength fading outward. */
    emit(now: number, ink: (cell: Cell, strength: number) => void) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const r = this.active[i]
            const due = Math.min(
                this.rings,
                Math.floor((now - r.born) / this.stepMs)
            )
            for (let ring = r.emitted + 1; ring <= due; ring++) {
                const strength = 1 - ring / (this.rings * 2.4)
                for (const cell of diamondRing(r.col, r.row, ring))
                    ink(cell, strength)
            }
            r.emitted = due
            if (due >= this.rings) this.active.splice(i, 1)
        }
    }
}

/**
 * The cells a pointer crossed going from `from` to `to`: every step after
 * `from`, ending at `to`, so a fast stroke leaves no gaps. Just `to` when
 * there is no previous position or the two match.
 */
export function cellsBetween(from: Cell | null, to: Cell): Cell[] {
    if (!from) return [to]
    const steps = Math.max(
        Math.abs(to.col - from.col),
        Math.abs(to.row - from.row)
    )
    if (steps === 0) return [to]
    return Array.from({ length: steps }, (_, i) => ({
        col: Math.round(from.col + ((to.col - from.col) * (i + 1)) / steps),
        row: Math.round(from.row + ((to.row - from.row) * (i + 1)) / steps),
    }))
}

/** Sizes a canvas for the device pixel ratio (capped at 2); draw in CSS px. */
export function fitCanvas(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
