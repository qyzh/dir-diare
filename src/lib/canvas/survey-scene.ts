import { onThemeChange } from '@/lib/client/theme-change'
import { fitCanvas } from '@/lib/canvas/graph-paper'
import {
    buildTerrainDots,
    dotStyle,
    liftAt,
    riseProgress,
    TONES,
    type TerrainDots,
} from '@/lib/canvas/survey-terrain'

/**
 * Draws the footer's survey terrain (see `survey-terrain.ts`) into a canvas
 * that fills `host`. The land waits as a flat plane of dots until `rise`,
 * then rises across the sheet once. The pointer lifts the dots near it a
 * little. Frames run only while something moves; with reduced motion the
 * land is drawn risen and stays still.
 *
 * Colours come from the `--survey-*` properties on `host`, so theme changes
 * flow through. `onLayout` reports the drawn size after each resize, so the
 * pins (DOM links over the canvas) can be placed to match.
 */
export interface SurveyScene {
    rise: () => void
    destroy: () => void
}

export function createSurveyScene(
    host: HTMLElement,
    canvas: HTMLCanvasElement,
    onLayout: (width: number, height: number) => void
): SurveyScene | null {
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let dots: TerrainDots | null = null
    let lift = new Float32Array(0)
    let colors: string[] = []
    let riseStart = -1
    let pointer: { x: number; y: number } | null = null
    let raf = 0

    function readColors() {
        const style = getComputedStyle(host)
        colors = TONES.map((tone) =>
            style.getPropertyValue(`--survey-${tone}`).trim()
        )
    }

    function measure() {
        const box = host.getBoundingClientRect()
        width = box.width
        height = box.height
        fitCanvas(canvas, ctx!, width, height)
        dots = buildTerrainDots(width, height)
        lift = new Float32Array(dots.count)
        onLayout(width, height)
    }

    /** Paints one frame; true while the rise or a lift is still moving. */
    function draw(now: number): boolean {
        ctx!.clearRect(0, 0, width, height)
        if (!dots) return false
        const still = reduce.matches
        const elapsed = still ? Infinity : riseStart < 0 ? 0 : now - riseStart
        const rising = !still && riseStart >= 0 && elapsed < Infinity
        let moving = false
        let current = -1
        let size = 1

        for (let i = 0; i < dots.count; i++) {
            const style = dots.style[i]
            if (style !== current) {
                current = style
                const look = dotStyle(style)
                ctx!.fillStyle = colors[TONES.indexOf(look.tone)]
                ctx!.globalAlpha = look.alpha
                size = look.size
            }
            const p =
                riseStart < 0 && !still
                    ? 0
                    : riseProgress(elapsed, dots.delay[i])
            if (rising && p < 1) moving = true

            if (!still) {
                const target = pointer
                    ? liftAt(
                          Math.hypot(
                              dots.x[i] - pointer.x,
                              dots.y[i] - pointer.y
                          )
                      )
                    : 0
                const gap = target - lift[i]
                if (Math.abs(gap) > 0.05) {
                    lift[i] += gap * 0.25
                    moving = true
                } else lift[i] = target
            }

            const y = dots.flatY[i] + (dots.y[i] - dots.flatY[i]) * p - lift[i]
            ctx!.fillRect(Math.round(dots.x[i]), Math.round(y), size, size)
        }
        ctx!.globalAlpha = 1
        return moving
    }

    function frame(now: number) {
        raf = draw(now) ? requestAnimationFrame(frame) : 0
    }

    function schedule() {
        if (!raf) raf = requestAnimationFrame(frame)
    }

    function redraw() {
        cancelAnimationFrame(raf)
        raf = 0
        frame(performance.now())
    }

    function onPointerMove(e: PointerEvent) {
        if (reduce.matches) return
        const box = host.getBoundingClientRect()
        pointer = { x: e.clientX - box.left, y: e.clientY - box.top }
        schedule()
    }

    function onPointerLeave() {
        pointer = null
        schedule()
    }

    readColors()
    measure()
    redraw()

    const resize = new ResizeObserver(() => {
        measure()
        redraw()
    })
    resize.observe(host)
    const offTheme = onThemeChange(() => {
        readColors()
        redraw()
    })
    reduce.addEventListener('change', redraw)
    host.addEventListener('pointermove', onPointerMove, { passive: true })
    host.addEventListener('pointerleave', onPointerLeave)

    return {
        rise() {
            if (riseStart >= 0) return
            riseStart = performance.now()
            redraw()
        },
        destroy() {
            cancelAnimationFrame(raf)
            resize.disconnect()
            offTheme()
            reduce.removeEventListener('change', redraw)
            host.removeEventListener('pointermove', onPointerMove)
            host.removeEventListener('pointerleave', onPointerLeave)
        },
    }
}
