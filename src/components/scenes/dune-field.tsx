'use client'

import { useEffect, useRef } from 'react'
import {
    DUNE_LEVELS,
    SLOPE_STEP,
    buildDunes,
    clearShade,
    duneHeight,
    duneLight,
    duneScreenY,
    pushAway,
    valleyY,
    type Rect,
} from '@/lib/canvas/dunes'

/**
 * Dotted dunes around a glowing gate, drawn on a canvas behind the
 * unauthorized page.
 *
 * - The ridges slowly drift, and the gate breathes.
 * - Stars twinkle in whole brightness steps, never by opacity.
 * - The pointer shoves the dots near it away and the gate flares as it
 *   approaches: the way in is refused.
 *
 * Fill the viewport behind the page; the canvas ignores the pointer. The page
 * marks two elements: `[data-dune-ring]` is where the gate sits, and
 * `[data-dune-clear]` is the text, around which the dots are dimmed and
 * thinned. With reduced motion it draws one still frame. It draws at a
 * coarser grid on large screens (each dot two pixels wide) and at about 30
 * frames a second, so the cost stays flat.
 */

const FRAME_MS = 33
/** Canvas pixels per CSS pixel, by page width: a coarser grid on big screens. */
const gridScale = (cssWidth: number) => (cssWidth > 1000 ? 2 : 1)

/** The brightness steps, from the page background up to the brightest ink. */
function ramp(): string[] {
    const style = getComputedStyle(document.documentElement)
    const read = (name: string, fallback: string) =>
        style.getPropertyValue(name).trim() || fallback
    const rgb = (hex: string): [number, number, number] => {
        const n = parseInt(hex.replace('#', ''), 16)
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    const from = rgb(read('--color-bg', '#151515'))
    const to = rgb(read('--color-text-bright', '#ebe7e2'))
    const stops = [0, 0.1, 0.22, 0.4, 0.55, 0.7, 0.85, 1]
    return stops.slice(0, DUNE_LEVELS).map((t) => {
        const [r, g, b] = from.map((c, i) => Math.round(c + (to[i] - c) * t))
        return `rgb(${r} ${g} ${b})`
    })
}

export function DuneField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) return

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        const colors = ramp()

        let scale = 1
        let w = 1
        let h = 1
        let field = buildDunes(1, 1)
        let px = new Float32Array(0)
        let py = new Float32Array(0)
        let sizes = new Uint8Array(0)
        let buckets: Uint32Array[] = []
        const counts = new Uint32Array(DUNE_LEVELS)

        // Pointer in canvas pixels; far off screen until it moves.
        let mx = -1e4
        let my = -1e4

        let raf = 0
        let start = 0
        let last = 0

        function build() {
            scale = gridScale(window.innerWidth)
            w = Math.max(1, Math.ceil(window.innerWidth / scale))
            h = Math.max(1, Math.ceil(window.innerHeight / scale))
            canvas!.width = w
            canvas!.height = h
            field = buildDunes(w, h)
            px = new Float32Array(field.count)
            py = new Float32Array(field.count)
            sizes = new Uint8Array(field.count)
            buckets = Array.from(
                { length: DUNE_LEVELS },
                () => new Uint32Array(field.count)
            )
        }

        /** An element's box in canvas pixels, or null if the page lacks it. */
        function boxOf(selector: string): Rect | null {
            const el = document.querySelector(selector)
            if (!el) return null
            const r = el.getBoundingClientRect()
            return {
                left: r.left / scale,
                top: r.top / scale,
                right: r.right / scale,
                bottom: r.bottom / scale,
            }
        }

        function draw(now: number, still: boolean) {
            if (!start) start = now
            const t = still ? 0 : (now - start) / 1000
            last = now

            const ring = boxOf('[data-dune-ring]')
            const clear = boxOf('[data-dune-clear]')
            const gx = ring ? (ring.left + ring.right) / 2 : w / 2
            const gy = ring ? (ring.top + ring.bottom) / 2 : h * 0.34
            // The terrain is laid out around its own valley; slide it so the
            // valley sits under the gate.
            const lift = gy - valleyY(h)
            const margin = Math.max(24, w * 0.07)

            counts.fill(0)
            const top = DUNE_LEVELS - 1
            const pushRadius = Math.max(40, w * 0.13)

            for (let i = 0; i < field.count; i++) {
                let level = field.level[i]
                let x: number
                let y: number
                let size = field.big[i] ? 2 : 1

                if (field.star[i]) {
                    x = field.sx[i]
                    y = field.sy[i]
                    if (!still) {
                        const s = Math.sin(t * 1.2 + field.phase[i] * 3)
                        if (s > 0.94) level = Math.min(top, level + 2)
                        else if (s < -0.92) level = Math.max(1, level - 2)
                    }
                } else {
                    const u = field.u[i]
                    const d = field.d[i]
                    const y0 = duneHeight(u, d, t)
                    const lit = duneLight(y0, duneHeight(u, d - SLOPE_STEP, t))
                    const jitter = field.jitter[i]
                    // Shadowed ground thins out so the ridges read as forms.
                    if (jitter > 0.14 + 0.86 * lit) continue
                    level = Math.max(
                        1,
                        Math.min(
                            top,
                            Math.round(1 + lit * 5.6 + (jitter - 0.5) * 0.8)
                        )
                    )
                    size = d > 0.9 && jitter > 0.7 ? 2 : 1
                    x = gx + u * w * 0.5
                    y = duneScreenY(h, d, y0) + lift
                }

                if (!still) {
                    const push = pushAway(x, y, mx, my, pushRadius, w * 0.05)
                    if (push.amount > 0) {
                        x += push.dx
                        y += push.dy
                        if (push.amount > w * 0.012)
                            level = Math.max(1, level - 1)
                    }
                }

                // Keep the text readable: thin the dots out in proportion to
                // how close they are to it, and dim the ones that stay.
                const shade = clearShade(x, y, clear, margin)
                if (shade > 0) {
                    if (field.keep[i] < shade * 0.94) continue
                    level = Math.max(1, level - Math.round(3.2 * shade))
                }

                px[i] = x
                py[i] = y
                sizes[i] = size
                buckets[level][counts[level]++] = i
            }

            ctx!.fillStyle = colors[0]
            ctx!.fillRect(0, 0, w, h)
            for (let level = 1; level < DUNE_LEVELS; level++) {
                const n = counts[level]
                if (!n) continue
                ctx!.fillStyle = colors[level]
                const list = buckets[level]
                for (let j = 0; j < n; j++) {
                    const i = list[j]
                    const size = sizes[i]
                    ctx!.fillRect(
                        Math.round(px[i]),
                        Math.round(py[i]),
                        size,
                        size
                    )
                }
            }

            drawGate(gx, gy, t, still)
        }

        /** The gate: a ring of bright pixels with a stepped halo. */
        function drawGate(gx: number, gy: number, t: number, still: boolean) {
            const r = Math.round(Math.min(22, Math.max(12, 0.034 * h)))
            const breath = still ? 0 : Math.sin(t * 1.4)
            const near = still
                ? 0
                : Math.max(0, 1 - Math.hypot(mx - gx, my - gy) / (0.45 * h))
            const top = DUNE_LEVELS - 1
            const rings = [
                {
                    r: r + 5 + Math.round(near * 5),
                    level: 1 + (near > 0.3 ? 1 : 0),
                },
                {
                    r: r + 3 + Math.round(near * 3),
                    level: 2 + (breath > 0.3 ? 1 : 0) + (near > 0.5 ? 1 : 0),
                },
                { r: r + 1, level: 4 + (breath > 0 ? 1 : 0) },
                { r, level: top },
                { r: r - 1, level: 6 },
            ]
            for (const ring of rings) {
                ctx!.fillStyle = colors[Math.min(top, ring.level)]
                const n = Math.ceil(ring.r * 8)
                for (let i = 0; i < n; i++) {
                    const a = (i / n) * Math.PI * 2
                    ctx!.fillRect(
                        Math.round(gx + Math.cos(a) * ring.r),
                        Math.round(gy + Math.sin(a) * ring.r),
                        1,
                        1
                    )
                }
            }
            // A faint glow inside the ring, on a fixed spiral so it never flickers.
            ctx!.fillStyle = colors[2]
            for (let i = 0; i < 40; i++) {
                const a = i * 2.399963
                const rr = Math.sqrt((i + 0.5) / 40) * (r - 3)
                ctx!.fillRect(
                    Math.round(gx + Math.cos(a) * rr),
                    Math.round(gy + Math.sin(a) * rr),
                    1,
                    1
                )
            }
        }

        function tick(now: number) {
            raf = requestAnimationFrame(tick)
            if (now - last < FRAME_MS) return
            draw(now, false)
        }

        function run() {
            cancelAnimationFrame(raf)
            if (reduce.matches) {
                draw(performance.now(), true)
            } else {
                start = 0
                last = 0
                raf = requestAnimationFrame(tick)
            }
        }

        const onPointer = (e: PointerEvent) => {
            mx = e.clientX / scale
            my = e.clientY / scale
        }
        const onLeave = () => {
            mx = -1e4
            my = -1e4
        }
        const onResize = () => {
            build()
            run()
        }

        build()
        run()

        window.addEventListener('resize', onResize)
        reduce.addEventListener('change', run)
        window.addEventListener('pointermove', onPointer, { passive: true })
        document.addEventListener('pointerleave', onLeave)

        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('resize', onResize)
            reduce.removeEventListener('change', run)
            window.removeEventListener('pointermove', onPointer)
            document.removeEventListener('pointerleave', onLeave)
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 h-full w-full [image-rendering:pixelated]"
        />
    )
}
