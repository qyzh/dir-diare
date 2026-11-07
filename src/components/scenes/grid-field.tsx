'use client'

import { useEffect, useRef } from 'react'
import { onThemeChange } from '@/lib/client/theme-change'
import {
    cellsBetween,
    fitCanvas,
    InkLayer,
    Ripples,
    type Cell,
} from '@/lib/canvas/graph-paper'

/**
 * Graph paper under the crystal's lamp, drawn on a canvas.
 *
 * - The grid draws itself outward from the lamp once, on load.
 * - Lines and cells near the lamp glow in stepped levels (pixel lighting).
 * - The pointer inks the cells it crosses; ink dries down the gold ramp
 *   (bright, gold, dim, deep) like pixel-art shading, never by opacity.
 * - A click or tap sends a diamond ripple of ink out from that cell.
 * - While idle, the lamp now and then flickers a cell near it.
 *
 * With reduced motion it draws the lit grid once and stays still. Frames are
 * only requested while something is changing and the hero is on screen.
 *
 * Layout comes from the hero: the canvas fills its full-bleed parent, the
 * lamp is the element marked `data-grid-lamp`, and the radii and palette are
 * the `--light-*` and `--grid-*` custom properties on `.home-hero`.
 */

const LEVELS = 6
const REVEAL_MS = 900
const TRAIL_LIFE = 1400
const FLICKER_LIFE = 1800
const RIPPLE_STEP_MS = 45
const RIPPLE_RINGS = 6
const RIPPLE_LIFE = 240

/** Rounds a 0..1 value down to one of `LEVELS` whole steps. */
const level = (v: number) => Math.floor(v * LEVELS)

export function GridField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        const host = canvas?.parentElement
        const hero = host?.closest<HTMLElement>('.home-hero')
        if (!canvas || !ctx || !host || !hero) return

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        let still = reduce.matches

        let w = 0
        let h = 0
        let cell = 32
        let ox = 0
        let cols = 0
        let rows = 0
        const lamp = { x: 0, y: 0, rx: 1, ry: 1 }
        const color = { line: '', lit: '', glow: '', ink: '', hot: '' }
        /** Lamp level (0..LEVELS) per cell; index = row * cols + col. */
        let light = new Uint8Array(0)
        /** Normalized lamp distance per cell, for the load reveal. */
        let reach = new Float32Array(0)
        let maxReach = 1

        const ink = new InkLayer()
        const ripples = new Ripples(RIPPLE_RINGS, RIPPLE_STEP_MS)
        let revealStart = still ? -Infinity : performance.now()
        let last: Cell | null = null
        let raf = 0
        let onScreen = true
        let flicker = 0

        const key = (col: number, row: number) => row * cols + col
        const inGrid = (col: number, row: number) =>
            col >= 0 && row >= 0 && col < cols && row < rows

        function measure() {
            const box = host!.getBoundingClientRect()
            const heroBox = hero!.getBoundingClientRect()
            const css = getComputedStyle(hero!)
            w = box.width
            h = box.height
            fitCanvas(canvas!, ctx!, w, h)

            cell = parseFloat(css.getPropertyValue('--grid-cell')) || 32
            // Align a grid line with the text column's left edge.
            ox = ((heroBox.left - box.left) % cell) - cell
            cols = Math.ceil((w - ox) / cell) + 1
            rows = Math.ceil(h / cell) + 1

            const mark = hero!.querySelector('[data-grid-lamp]')
            const at = mark?.getBoundingClientRect()
            lamp.x = at ? at.left + at.width / 2 - box.left : w * 0.8
            lamp.y = at ? at.top + at.height / 2 - box.top : h * 0.3
            lamp.rx = parseFloat(css.getPropertyValue('--light-rx')) || 400
            lamp.ry = parseFloat(css.getPropertyValue('--light-ry')) || 200

            color.line = css.getPropertyValue('--grid-line').trim()
            color.lit = css.getPropertyValue('--grid-lit').trim()
            color.glow = css.getPropertyValue('--grid-glow').trim()
            color.ink = css.getPropertyValue('--grid-ink').trim()
            color.hot = css.getPropertyValue('--grid-ink-hot').trim()

            light = new Uint8Array(cols * rows)
            reach = new Float32Array(cols * rows)
            maxReach = 0
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    const dx = (ox + (col + 0.5) * cell - lamp.x) / lamp.rx
                    const dy = ((row + 0.5) * cell - lamp.y) / lamp.ry
                    const d = Math.hypot(dx, dy)
                    light[key(col, row)] = level(Math.max(0, 1 - d) ** 1.6)
                    reach[key(col, row)] = d
                    maxReach = Math.max(maxReach, d)
                }
            }
            ink.clear()
        }

        function addInk(
            col: number,
            row: number,
            strength: number,
            life: number,
            now: number
        ) {
            if (inGrid(col, row)) ink.add(key(col, row), strength, life, now)
        }

        function draw(now: number) {
            ctx!.clearRect(0, 0, w, h)
            const revealing = now - revealStart < REVEAL_MS
            const t = revealing ? (now - revealStart) / REVEAL_MS : 1
            // Ease out, in whole cells, so the grid steps rather than glides.
            const shown = revealing
                ? (1 - (1 - t) ** 3) * (maxReach + 0.2)
                : Infinity
            const visible = (col: number, row: number) =>
                inGrid(col, row) && reach[key(col, row)] <= shown

            // Lamp glow, filled per cell in stepped levels.
            ctx!.fillStyle = color.glow
            for (let lit = 1; lit <= LEVELS; lit++) {
                ctx!.globalAlpha = (lit / LEVELS) * 0.5
                ctx!.beginPath()
                for (let row = 0; row < rows; row++) {
                    for (let col = 0; col < cols; col++) {
                        const k = key(col, row)
                        if (light[k] !== lit || !visible(col, row)) continue
                        ctx!.rect(
                            ox + col * cell + 1,
                            row * cell + 1,
                            cell - 1,
                            cell - 1
                        )
                    }
                }
                ctx!.fill()
            }

            // Grid lines: a faint base, then lamp-lit segments by level.
            // A segment takes the brightest of the cells it borders.
            const paths = Array.from({ length: LEVELS + 1 }, () => new Path2D())
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    if (!visible(col, row)) continue
                    const x = ox + col * cell + 0.5
                    const y = row * cell + 0.5
                    const here = light[key(col, row)]
                    const up = row > 0 ? light[key(col, row - 1)] : 0
                    const left = col > 0 ? light[key(col - 1, row)] : 0
                    const top = Math.max(here, up)
                    const side = Math.max(here, left)
                    paths[top].moveTo(x, y)
                    paths[top].lineTo(x + cell, y)
                    paths[side].moveTo(x, y)
                    paths[side].lineTo(x, y + cell)
                }
            }
            ctx!.lineWidth = 1
            paths.forEach((path, lit) => {
                ctx!.strokeStyle = lit === 0 ? color.line : color.lit
                // Lit lines start barely above the base so the lamp has no edge.
                ctx!.globalAlpha =
                    lit === 0 ? 0.55 : 0.12 + (lit / LEVELS) ** 1.3 * 0.75
                ctx!.stroke(path)
            })

            // Ripples emit one diamond ring per step.
            ripples.emit(now, ({ col, row }, strength) =>
                addInk(col, row, strength, RIPPLE_LIFE, now)
            )

            // Ink: each cell's remaining strength picks a step of the gold
            // ramp, so it dries hot → gold → dim → deep → gone.
            const ramp = [color.glow, color.lit, color.ink, color.hot]
            ctx!.globalAlpha = 0.92
            ink.paint(now, (k, shade) => {
                ctx!.fillStyle = ramp[shade]
                const col = k % cols
                const row = (k - col) / cols
                ctx!.fillRect(
                    ox + col * cell + 1,
                    row * cell + 1,
                    cell - 1,
                    cell - 1
                )
            })
            ctx!.globalAlpha = 1

            return revealing || ink.size > 0 || ripples.size > 0
        }

        function frame(now: number) {
            raf = 0
            if (draw(now) && onScreen && !document.hidden) kick()
        }
        function kick() {
            if (!raf) raf = requestAnimationFrame(frame)
        }

        function cellAt(e: PointerEvent) {
            const box = canvas!.getBoundingClientRect()
            const x = e.clientX - box.left
            const y = e.clientY - box.top
            if (x < 0 || y < 0 || x >= box.width || y >= box.height) return null
            return {
                col: Math.floor((x - ox) / cell),
                row: Math.floor(y / cell),
            }
        }

        function onMove(e: PointerEvent) {
            if (still || !onScreen) return
            const at = cellAt(e)
            if (!at) {
                last = null
                return
            }
            const now = performance.now()
            // Ink every cell between the last and current position.
            for (const { col, row } of cellsBetween(last, at)) {
                addInk(col, row, 0.9, TRAIL_LIFE, now)
                addInk(col + 1, row, 0.25, TRAIL_LIFE * 0.6, now)
                addInk(col - 1, row, 0.25, TRAIL_LIFE * 0.6, now)
                addInk(col, row + 1, 0.25, TRAIL_LIFE * 0.6, now)
                addInk(col, row - 1, 0.25, TRAIL_LIFE * 0.6, now)
            }
            last = at
            kick()
        }

        function onDown(e: PointerEvent) {
            if (still || !onScreen) return
            const at = cellAt(e)
            if (!at) return
            const now = performance.now()
            addInk(at.col, at.row, 1, RIPPLE_LIFE, now)
            ripples.add(at, now)
            kick()
        }

        function scheduleFlicker() {
            window.clearTimeout(flicker)
            if (still) return
            flicker = window.setTimeout(
                () => {
                    if (onScreen && !document.hidden) {
                        const angle = Math.random() * Math.PI * 2
                        const r = Math.sqrt(Math.random()) * 0.6
                        const x = lamp.x + Math.cos(angle) * lamp.rx * r
                        const y = lamp.y + Math.sin(angle) * lamp.ry * r
                        const col = Math.floor((x - ox) / cell)
                        const row = Math.floor(y / cell)
                        addInk(col, row, 0.55, FLICKER_LIFE, performance.now())
                        kick()
                    }
                    scheduleFlicker()
                },
                1800 + Math.random() * 1600
            )
        }

        function onMotionPreference() {
            still = reduce.matches
            if (still) {
                ink.clear()
                ripples.clear()
                revealStart = -Infinity
            }
            scheduleFlicker()
            kick()
        }

        const resize = new ResizeObserver(() => {
            measure()
            kick()
        })
        resize.observe(host)
        resize.observe(hero)
        const offTheme = onThemeChange(() => {
            measure()
            kick()
        })

        const seen = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting
            if (onScreen) kick()
        })
        seen.observe(canvas)

        const onVisibility = () => {
            if (!document.hidden) kick()
        }

        measure()
        kick()
        scheduleFlicker()
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('pointerdown', onDown, { passive: true })
        document.addEventListener('visibilitychange', onVisibility)
        reduce.addEventListener('change', onMotionPreference)

        return () => {
            cancelAnimationFrame(raf)
            window.clearTimeout(flicker)
            resize.disconnect()
            offTheme()
            seen.disconnect()
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerdown', onDown)
            document.removeEventListener('visibilitychange', onVisibility)
            reduce.removeEventListener('change', onMotionPreference)
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            aria-hidden
            className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,black_62%,transparent)]"
        />
    )
}
