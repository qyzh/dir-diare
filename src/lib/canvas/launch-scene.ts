import { onThemeChange } from '@/lib/client/theme-change'
import {
    cellsBetween,
    fitCanvas,
    InkLayer,
    Ripples,
    type Cell,
} from '@/lib/canvas/graph-paper'
import {
    flameRole,
    NOZZLE,
    ROCKET,
    ROCKET_H,
    ROCKET_PAINT,
    ROCKET_W,
} from '@/lib/canvas/rocket-sprite'

/**
 * The footer launchpad, drawn into graph-paper cells on a canvas: 8px
 * squares with a heavier line every 32px (the hero grid's spacing).
 *
 * Everything is pixel art filled into cells: rocket, tower, pad, moon and
 * stars. The rocket climbs one cell at a time. Countdown digits, exhaust and
 * pointer strokes are ink that dries through the gold ramp, as in the hero;
 * smoke dries through the warm greys.
 *
 * The React component owns the launch phases and calls `countdown`,
 * `liftoff` and `arrive`; this module only draws. With reduced motion it
 * shows each state without animating between them.
 */

/** From liftoff until the rocket has cleared the top edge. */
export const FLIGHT_MS = 2800

const CELL = 8
const MAJOR = 4
const ROLLOUT_MS = 900
// Ink shows for about 70% of its life, so a digit lasts most of its second.
const DIGIT_LIFE = 1350
const TRAIL_LIFE = 1200
const EXHAUST_LIFE = 1700
const RIPPLE_RINGS = 7
const RIPPLE_STEP_MS = 40
const RIPPLE_LIFE = 220
const SMOKE_DRAG = 1.4

const DIGITS: Record<number, string[]> = {
    3: ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
    2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
}

const COLORS = [
    'line',
    'deep',
    'dim',
    'gold',
    'hot',
    'muted',
    'faint',
    'mid',
    'main',
    'bright',
] as const
type Palette = Record<(typeof COLORS)[number], string>

/** Fixed noise per cell, so stars and dust sit in the same place each visit. */
function hash(col: number, row: number) {
    const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453
    return n - Math.floor(n)
}

interface Smoke {
    x: number
    y: number
    vx: number
    vy: number
    born: number
    life: number
}

type Mode = 'docked' | 'counting' | 'flight' | 'gone' | 'rollout'

export interface LaunchScene {
    /** Shows countdown digit `n` (3, 2 or 1) and lights the engine. */
    countdown(n: number): void
    liftoff(): void
    /** The rocket has left; draw a fresh one onto the pad. */
    arrive(): void
    /** Whether clicking the docked rocket asks for a launch. */
    setLaunchable(launchable: boolean): void
    destroy(): void
}

export function createLaunchScene(
    scene: HTMLElement,
    canvas: HTMLCanvasElement,
    onLaunch: () => void
): LaunchScene | null {
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let still = reduce.matches

    let w = 0
    let h = 0
    let cols = 0
    let rows = 0
    let ground = 0
    let rocketCol = 0
    let rocketTop = 0
    let digitAt: Cell = { col: 0, row: 0 }
    let digitScale = 1
    let moon = { col: 0, row: 0, r: 4.5 }
    let stars: Cell[] = []
    let dust: Cell[] = []
    const paint = {} as Palette

    let mode: Mode = 'docked'
    let modeStart = 0
    let count = 0
    let altitude = 0
    let launchable = false
    const ink = new InkLayer()
    const ripples = new Ripples(RIPPLE_RINGS, RIPPLE_STEP_MS)
    const smoke: Smoke[] = []
    let smokeDue = 0
    let lastFrame = 0
    let last: Cell | null = null
    let raf = 0
    let onScreen = false
    let twinkle = 0

    const key = (c: Cell) => c.row * cols + c.col
    const inGrid = (c: Cell) =>
        c.col >= 0 && c.row >= 0 && c.col < cols && c.row < rows
    function addInk(c: Cell, strength: number, life: number, now: number) {
        if (inGrid(c)) ink.add(key(c), strength, life, now)
    }
    function fill(col: number, row: number, color: string) {
        ctx!.fillStyle = color
        ctx!.fillRect(col * CELL + 1, row * CELL + 1, CELL - 1, CELL - 1)
    }

    function measure() {
        const box = scene.getBoundingClientRect()
        const css = getComputedStyle(scene)
        w = box.width
        h = box.height
        fitCanvas(canvas, ctx!, w, h)
        cols = Math.ceil(w / CELL)
        rows = Math.ceil(h / CELL)
        ground = rows - 4
        // Centered, which keeps the flight path clear of the moon and its note.
        rocketCol = Math.round(cols / 2) - Math.floor(ROCKET_W / 2)
        // The rocket stands on the pad, which is the row above the ground.
        rocketTop = ground - 1 - ROCKET_H
        digitScale = cols >= 60 ? 2 : 1
        // The scene spans the viewport, so place things from the centered
        // rocket rather than the edges: digits left of the tower, the moon
        // 36 cells right of center (or 8 from the edge on narrow screens).
        // The CSS note beside the moon follows the same rule.
        digitAt = {
            col: Math.max(2, rocketCol - 8 - 5 * digitScale),
            row: ground - 3 - 7 * digitScale,
        }
        moon = {
            col: Math.min(Math.round(cols / 2) + 36, cols - 8),
            row: 8,
            r: 4.5,
        }
        for (const name of COLORS)
            paint[name] = css.getPropertyValue(`--launch-${name}`).trim()

        stars = []
        for (let row = 1; row < ground - 6; row++) {
            for (let col = 0; col < cols; col++) {
                if (hash(col, row) < 0.982) continue
                if (Math.hypot(col - moon.col, row - moon.row) < moon.r + 2)
                    continue
                if (
                    col >= rocketCol - 5 &&
                    col <= rocketCol + ROCKET_W &&
                    row >= rocketTop - 1
                )
                    continue
                stars.push({ col, row })
            }
        }
        dust = []
        for (let row = ground + 1; row < rows; row++)
            for (let col = 0; col < cols; col++)
                if (hash(col + 17, row * 3) > 0.8) dust.push({ col, row })
        ink.clear()
        smoke.length = 0
    }

    function puff(n: number, now: number, speed = 1) {
        const x = rocketCol + NOZZLE + 0.5
        for (let i = 0; i < n; i++) {
            const side = Math.random() < 0.5 ? -1 : 1
            smoke.push({
                x: x + (Math.random() - 0.5) * 2,
                y: ground - 1.5,
                vx: side * (5 + Math.random() * 14) * speed,
                vy: -(0.5 + Math.random() * 2),
                born: now,
                life: 1300 + Math.random() * 1300,
            })
        }
    }

    function drawGrid() {
        const minor = new Path2D()
        const major = new Path2D()
        for (let col = 0; col <= cols; col++) {
            const path = col % MAJOR === 0 ? major : minor
            path.moveTo(col * CELL + 0.5, 0)
            path.lineTo(col * CELL + 0.5, h)
        }
        for (let row = 0; row <= rows; row++) {
            const path = row % MAJOR === 0 ? major : minor
            path.moveTo(0, row * CELL + 0.5)
            path.lineTo(w, row * CELL + 0.5)
        }
        ctx!.lineWidth = 1
        ctx!.strokeStyle = paint.line
        ctx!.globalAlpha = 0.28
        ctx!.stroke(minor)
        ctx!.globalAlpha = 0.7
        ctx!.stroke(major)
        ctx!.globalAlpha = 1
    }

    function drawSky() {
        for (const star of stars) {
            ctx!.fillStyle =
                hash(star.row, star.col) > 0.7 ? paint.faint : paint.muted
            ctx!.fillRect(star.col * CELL + 2, star.row * CELL + 2, 5, 5)
        }
        const r = Math.ceil(moon.r)
        for (let dr = -r; dr <= r; dr++) {
            for (let dc = -r; dc <= r; dc++) {
                if (Math.hypot(dc, dr) > moon.r) continue
                const crater =
                    (dc === 1 && dr === 1) ||
                    (dc === 2 && dr === -2) ||
                    (dc === -1 && dr === 2) ||
                    (dc === -2 && dr === 0)
                const lit = dc + dr < -1.5
                fill(
                    moon.col + dc,
                    moon.row + dr,
                    crater ? paint.muted : lit ? paint.mid : paint.faint
                )
            }
        }
    }

    function drawSite(now: number) {
        for (let col = 0; col < cols; col++) fill(col, ground, paint.line)
        ctx!.globalAlpha = 0.6
        for (const d of dust) fill(d.col, d.row, paint.line)
        ctx!.globalAlpha = 1
        for (let col = rocketCol - 6; col <= rocketCol + ROCKET_W + 3; col++)
            fill(col, ground - 1, paint.muted)

        // Launch tower: two rails with rungs, a beacon on top.
        const tower = rocketCol - 4
        for (let row = rocketTop + 2; row <= ground - 2; row++) {
            fill(tower, row, paint.muted)
            fill(tower + 2, row, paint.muted)
            if ((row - rocketTop) % 2 === 0) fill(tower + 1, row, paint.line)
        }
        const blinking = mode === 'counting' && Math.floor(now / 250) % 2 === 0
        fill(tower + 1, rocketTop + 1, blinking ? paint.hot : paint.deep)
        // The arms hold the rocket until T−1.
        const held = mode === 'docked' || (mode === 'counting' && count > 1)
        if (held) {
            for (const row of [rocketTop + 5, rocketTop + 11])
                for (let col = tower + 3; col <= rocketCol + 1; col++)
                    fill(col, row, paint.muted)
        }
    }

    function drawSmoke(now: number) {
        const shades = [paint.muted, paint.faint, paint.mid, paint.main]
        ctx!.globalAlpha = 0.9
        for (let i = smoke.length - 1; i >= 0; i--) {
            const s = smoke[i]
            const age = now - s.born
            if (age >= s.life) {
                smoke.splice(i, 1)
                continue
            }
            const t = age / 1000
            const drift = (1 - Math.exp(-SMOKE_DRAG * t)) / SMOKE_DRAG
            const col = Math.floor(s.x + s.vx * drift)
            const row = Math.min(
                ground - 1,
                Math.floor(s.y + s.vy * drift - 0.4 * t)
            )
            const left = 1 - age / s.life
            const color = shades[Math.min(3, Math.floor(left * 4))]
            fill(col, row, color)
            if (left > 0.6) fill(col + Math.sign(s.vx), row, color)
        }
        ctx!.globalAlpha = 1
    }

    /** A hot core with gold edges near the nozzle, cooling to a dim tail. */
    function drawFlame(row: number, col: number, length: number, now: number) {
        const flicker = Math.floor(now / 70)
        const len = Math.max(
            1,
            Math.round(length) + (hash(flicker, 3) < 0.5 ? 0 : 1)
        )
        for (let k = 0; k < len; k++) {
            fill(col, row + k, paint[flameRole(k, len, 0)])
            if (k >= 4) continue
            for (const dc of [-1, 1]) {
                if (hash(flicker + dc * 7, k) < 0.3) continue
                fill(col + dc, row + k, paint[flameRole(k, len, dc)])
            }
        }
    }

    /** `shown` counts sprite rows from the bottom; fresh rows draw hot. */
    function drawRocket(
        lift: number,
        shake: number,
        shown = ROCKET_H,
        fresh = -1
    ) {
        for (let i = 0; i < ROCKET_H; i++) {
            const fromBottom = ROCKET_H - 1 - i
            if (fromBottom >= shown) continue
            for (let j = 0; j < ROCKET_W; j++) {
                const ch = ROCKET[i][j]
                if (ch === '.') continue
                fill(
                    rocketCol + j + shake,
                    rocketTop + i - lift,
                    fromBottom === fresh
                        ? paint.hot
                        : paint[ROCKET_PAINT[ch as keyof typeof ROCKET_PAINT]]
                )
            }
        }
    }

    function draw(now: number) {
        const dt = lastFrame ? Math.min(100, now - lastFrame) : 16
        lastFrame = now
        ctx!.clearRect(0, 0, w, h)
        drawGrid()
        drawSky()
        drawSite(now)

        ripples.emit(now, (cell, strength) =>
            addInk(cell, strength, RIPPLE_LIFE, now)
        )
        const ramp = [paint.deep, paint.dim, paint.gold, paint.hot]
        ink.paint(now, (k, shade) => {
            const col = k % cols
            fill(col, (k - col) / cols, ramp[shade])
        })
        if (still && mode === 'counting') {
            // Without motion the digit is printed, not inked.
            for (const cell of digitCells(count))
                fill(cell.col, cell.row, paint.gold)
        }

        drawSmoke(now)

        const nozzle = rocketCol + NOZZLE
        const base = rocketTop + ROCKET_H
        let animating = ink.size > 0 || ripples.size > 0 || smoke.length > 0
        switch (mode) {
            case 'docked':
                drawRocket(0, 0)
                break
            case 'counting': {
                if (!still) {
                    drawFlame(base, nozzle, 4 - count, now)
                    animating = true
                }
                const rumble =
                    !still && count === 1 && Math.floor(now / 90) % 3 === 0
                drawRocket(0, rumble ? 1 : 0)
                break
            }
            case 'flight': {
                const t = now - modeStart
                const travel = rocketTop + ROCKET_H + 6
                const lift = Math.round((t / FLIGHT_MS) ** 2.3 * travel)
                // Exhaust: leave ink in every row the nozzle has passed.
                for (let r = altitude + 1; r <= lift; r++) {
                    addInk(
                        { col: nozzle, row: base - r },
                        0.8,
                        EXHAUST_LIFE,
                        now
                    )
                    addInk(
                        { col: nozzle - 1, row: base - r },
                        0.35,
                        EXHAUST_LIFE,
                        now
                    )
                    addInk(
                        { col: nozzle + 1, row: base - r },
                        0.35,
                        EXHAUST_LIFE,
                        now
                    )
                }
                if (lift !== altitude) {
                    altitude = lift
                    scene.dataset.altitude = String(lift)
                }
                if (t < 1200) {
                    smokeDue += dt * 0.03
                    const n = Math.floor(smokeDue)
                    smokeDue -= n
                    puff(n, now, 1 + t / 1200)
                }
                const shake = t < 300 && Math.floor(t / 60) % 2 === 0 ? 1 : 0
                drawFlame(
                    base - lift,
                    nozzle + shake,
                    4 + Math.min(1, t / 500) * 4,
                    now
                )
                drawRocket(lift, shake)
                if (lift >= travel) {
                    mode = 'gone'
                    delete scene.dataset.altitude
                }
                animating = true
                break
            }
            case 'rollout': {
                const age = now - modeStart
                const perRow = ROLLOUT_MS / ROCKET_H
                const shown = Math.min(ROCKET_H, Math.floor(age / perRow) + 1)
                const newest = shown - 1
                drawRocket(
                    0,
                    0,
                    shown,
                    age - newest * perRow < 110 ? newest : -1
                )
                if (age >= ROLLOUT_MS) mode = 'docked'
                animating = true
                break
            }
        }
        return animating
    }

    function digitCells(n: number): Cell[] {
        const cells: Cell[] = []
        const rowsOf = DIGITS[n] ?? []
        rowsOf.forEach((line, dy) =>
            [...line].forEach((ch, dx) => {
                if (ch !== '#') return
                for (let sy = 0; sy < digitScale; sy++)
                    for (let sx = 0; sx < digitScale; sx++)
                        cells.push({
                            col: digitAt.col + dx * digitScale + sx,
                            row: digitAt.row + dy * digitScale + sy,
                        })
            })
        )
        return cells
    }

    function frame(now: number) {
        raf = 0
        if (draw(now) && onScreen && !document.hidden) kick()
        else lastFrame = 0
    }
    function kick() {
        if (!raf) raf = requestAnimationFrame(frame)
    }

    function cellAt(e: PointerEvent): Cell | null {
        const box = scene.getBoundingClientRect()
        const x = e.clientX - box.left
        const y = e.clientY - box.top
        if (x < 0 || y < 0 || x >= box.width || y >= box.height) return null
        return { col: Math.floor(x / CELL), row: Math.floor(y / CELL) }
    }
    const onRocket = (c: Cell) =>
        mode === 'docked' &&
        c.col >= rocketCol &&
        c.col < rocketCol + ROCKET_W &&
        c.row >= rocketTop &&
        c.row < rocketTop + ROCKET_H

    function onMove(e: PointerEvent) {
        const at = cellAt(e)
        scene.style.cursor = at && launchable && onRocket(at) ? 'pointer' : ''
        if (still || !at) return
        const now = performance.now()
        for (const cell of cellsBetween(last, at)) {
            addInk(cell, 0.9, TRAIL_LIFE, now)
            for (const [dc, dr] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ])
                addInk(
                    { col: cell.col + dc, row: cell.row + dr },
                    0.25,
                    TRAIL_LIFE * 0.6,
                    now
                )
        }
        last = at
        kick()
    }

    function onDown(e: PointerEvent) {
        const at = cellAt(e)
        if (!at) return
        if (launchable && onRocket(at)) {
            onLaunch()
            return
        }
        if (still) return
        const now = performance.now()
        addInk(at, 1, RIPPLE_LIFE, now)
        ripples.add(at, now)
        kick()
    }

    function onLeave() {
        last = null
        scene.style.cursor = ''
    }

    function scheduleTwinkle() {
        window.clearTimeout(twinkle)
        if (still) return
        twinkle = window.setTimeout(
            () => {
                if (onScreen && !document.hidden && stars.length) {
                    const star = stars[Math.floor(Math.random() * stars.length)]
                    addInk(star, 0.95, 800, performance.now())
                    kick()
                }
                scheduleTwinkle()
            },
            1400 + Math.random() * 1600
        )
    }

    function onMotionPreference() {
        still = reduce.matches
        if (still) {
            ink.clear()
            ripples.clear()
            smoke.length = 0
            if (mode === 'flight') mode = 'gone'
            if (mode === 'rollout') mode = 'docked'
            delete scene.dataset.altitude
        }
        scheduleTwinkle()
        kick()
    }

    const resize = new ResizeObserver(() => {
        measure()
        kick()
    })
    resize.observe(scene)
    const offTheme = onThemeChange(() => {
        measure()
        kick()
    })
    const seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting
        if (onScreen) kick()
    })
    seen.observe(scene)
    const onVisibility = () => {
        if (!document.hidden) kick()
    }

    scene.addEventListener('pointermove', onMove)
    scene.addEventListener('pointerdown', onDown)
    scene.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)
    reduce.addEventListener('change', onMotionPreference)
    scheduleTwinkle()

    return {
        countdown(n) {
            const now = performance.now()
            mode = 'counting'
            count = n
            if (!still) {
                for (const cell of digitCells(n))
                    addInk(cell, 1, DIGIT_LIFE, now)
                if (n === 1) puff(8, now, 0.5)
            }
            kick()
        },
        liftoff() {
            const now = performance.now()
            altitude = 0
            smokeDue = 0
            if (still) {
                mode = 'gone'
            } else {
                mode = 'flight'
                modeStart = now
                puff(16, now, 1.2)
            }
            kick()
        },
        arrive() {
            delete scene.dataset.altitude
            if (still) {
                mode = 'docked'
            } else {
                mode = 'rollout'
                modeStart = performance.now()
            }
            kick()
        },
        setLaunchable(value) {
            launchable = value
            if (!value) scene.style.cursor = ''
        },
        destroy() {
            cancelAnimationFrame(raf)
            window.clearTimeout(twinkle)
            resize.disconnect()
            offTheme()
            seen.disconnect()
            scene.removeEventListener('pointermove', onMove)
            scene.removeEventListener('pointerdown', onDown)
            scene.removeEventListener('pointerleave', onLeave)
            document.removeEventListener('visibilitychange', onVisibility)
            reduce.removeEventListener('change', onMotionPreference)
            delete scene.dataset.altitude
        },
    }
}
