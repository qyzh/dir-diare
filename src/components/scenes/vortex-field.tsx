'use client'

import { useEffect, useRef } from 'react'
import {
    VORTEX_LEVELS,
    buildVortex,
    orbitSpeed,
    textShade,
    vortexLayout,
} from '@/lib/canvas/vortex'

/**
 * A stippled black hole drawn on a canvas, behind the 404 page.
 *
 * - Dots on a tilted disk orbit the hole, the inner ones faster, so the
 *   spiral arms slowly keep winding.
 * - Stars twinkle in whole brightness steps, never by opacity.
 * - The hole and its stars drift a little towards the pointer.
 *
 * Fill the nearest positioned parent; the canvas ignores the pointer. With
 * reduced motion it draws one still frame. It draws at a coarser grid on large
 * screens (each dot two pixels wide) so the cost stays flat, and at about 30
 * frames a second, since nothing here moves fast.
 */

const FRAME_MS = 33
/** Canvas pixels per CSS pixel, by page width: a coarser grid on big screens. */
const gridScale = (cssWidth: number) => (cssWidth > 1000 ? 2 : 1)

/** The brightness steps, from the page background up to the brightest ink. */
function ramp(): string[] {
    const style = getComputedStyle(document.documentElement)
    const read = (name: string, fallback: string) =>
        style.getPropertyValue(name).trim() || fallback
    const lerp = (a: number, b: number, t: number) =>
        Math.round(a + (b - a) * t)
    const rgb = (hex: string): [number, number, number] => {
        const n = parseInt(hex.replace('#', ''), 16)
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    const from = rgb(read('--color-bg', '#151515'))
    const to = rgb(read('--color-text-bright', '#ebe7e2'))
    const stops = [0, 0.14, 0.3, 0.5, 0.66, 0.84, 1]
    return stops.slice(0, VORTEX_LEVELS).map((t) => {
        const [r, g, b] = from.map((c, i) => lerp(c, to[i], t))
        return `rgb(${r} ${g} ${b})`
    })
}

export function VortexField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        const host = canvas?.parentElement
        if (!canvas || !ctx || !host) return

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        const colors = ramp()

        let layout = vortexLayout(1, 1)
        let field = buildVortex(layout)
        let w = 0
        let h = 0
        let px = new Float32Array(0)
        let py = new Float32Array(0)
        let buckets: Uint32Array[] = []
        const counts = new Uint32Array(VORTEX_LEVELS)

        // Pointer, as -0.5..0.5 across the window, and the eased offset.
        let tx = 0
        let ty = 0
        let ox = 0
        let oy = 0

        let raf = 0
        let start = 0
        let last = 0

        function build() {
            const css = host!.getBoundingClientRect()
            const scale = gridScale(css.width)
            w = Math.max(1, Math.ceil(css.width / scale))
            h = Math.max(1, Math.ceil(css.height / scale))
            canvas!.width = w
            canvas!.height = h
            layout = vortexLayout(w, h)
            field = buildVortex(layout)
            px = new Float32Array(field.count)
            py = new Float32Array(field.count)
            buckets = Array.from(
                { length: VORTEX_LEVELS },
                () => new Uint32Array(field.count)
            )
        }

        function draw(now: number, still: boolean) {
            if (!start) start = now
            const t = (now - start) / 1000
            const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
            last = now

            if (!still) {
                const k = 1 - Math.exp(-dt * 4)
                ox += (tx * 0.035 * w - ox) * k
                oy += (ty * 0.035 * h - oy) * k
            }

            const { cx, cy, rc, tilt, cosR, sinR, wide } = layout
            const ccx = cx + ox
            const ccy = cy + oy
            counts.fill(0)

            for (let i = 0; i < field.count; i++) {
                let level = field.level[i]
                let x: number
                let y: number

                if (field.kind[i]) {
                    x = field.sx[i] + ox * 0.35
                    y = field.sy[i] + oy * 0.35
                    if (!still) {
                        const s = Math.sin(t * 1.3 + field.phase[i] * 3.1)
                        if (s > 0.93)
                            level = Math.min(VORTEX_LEVELS - 1, level + 2)
                        else if (s < -0.9) level = Math.max(0, level - 1)
                    }
                } else {
                    const r = field.r[i]
                    const a = still
                        ? field.th[i]
                        : field.th[i] + t * orbitSpeed(rc, r)
                    const dx = r * Math.cos(a)
                    const dy = r * Math.sin(a) * tilt
                    x = ccx + dx * cosR - dy * sinR
                    y = ccy + dx * sinR + dy * cosR
                    if (field.phase[i] % 1 > 0.985)
                        level = Math.min(VORTEX_LEVELS - 1, level + 1)
                }

                px[i] = x
                py[i] = y
                const shade = textShade(x / w, y / h, wide)
                if (shade > 0)
                    level = Math.max(0, level - Math.round(2.4 * shade))
                buckets[level][counts[level]++] = i
            }

            ctx!.fillStyle = colors[0]
            ctx!.fillRect(0, 0, w, h)
            for (let level = 1; level < VORTEX_LEVELS; level++) {
                const n = counts[level]
                if (!n) continue
                ctx!.fillStyle = colors[level]
                const list = buckets[level]
                for (let j = 0; j < n; j++) {
                    const i = list[j]
                    const size = field.big[i] ? 2 : 1
                    ctx!.fillRect(
                        Math.round(px[i]),
                        Math.round(py[i]),
                        size,
                        size
                    )
                }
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
            tx = e.clientX / window.innerWidth - 0.5
            ty = e.clientY / window.innerHeight - 0.5
        }

        build()
        run()

        const observer = new ResizeObserver(() => {
            build()
            run()
        })
        observer.observe(host)
        reduce.addEventListener('change', run)
        window.addEventListener('pointermove', onPointer, { passive: true })

        return () => {
            cancelAnimationFrame(raf)
            observer.disconnect()
            reduce.removeEventListener('change', run)
            window.removeEventListener('pointermove', onPointer)
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full [image-rendering:pixelated]"
        />
    )
}
