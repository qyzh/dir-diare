import { DOT_FRAME_MS } from '@/lib/canvas/dot-field'
import { fitCanvas } from '@/lib/canvas/graph-paper'
import {
    buildShallowTerrainDots,
    buildTerrainDots,
    dotStyle,
    FIREFLIES,
    fireflyState,
    liftAt,
    riseProgress,
    SHALLOW_FIREFLIES,
    SHALLOW_LIFT_MAX,
    SHALLOW_LIFT_RADIUS,
    TONES,
    type TerrainDots,
    type TerrainMode,
} from '@/lib/canvas/survey-terrain'
import { onThemeChange } from '@/lib/client/theme-change'

/**
 * Draws the footer's survey terrain (see `survey-terrain.ts`) into a canvas
 * that fills `host`. The land waits as a flat plane of dots until `rise`,
 * then rises across the sheet once. The pointer lifts the dots near it a
 * little, while six golden pixel fireflies drift low in the valley. Frames
 * throttle to ~30fps when settled and pause off-screen or in reduced motion.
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
    onLayout: (width: number, height: number) => void,
    mode: TerrainMode = 'full'
): SurveyScene | null {
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const isShallow = mode === 'shallow'
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let dots: TerrainDots | null = null
    let lift = new Float32Array(0)
    let colors: string[] = []
    let fireflyColor = '#c4aa7e'
    let fireflyBright = '#e6cea5'
    let riseStart = -1
    let pointer: { x: number; y: number } | null = null
    let raf = 0
    let onScreen = true
    let settled = false
    let lastFireflyFrame = 0

    function readColors() {
        const style = getComputedStyle(host)
        colors = TONES.map((tone) =>
            style.getPropertyValue(`--survey-${tone}`).trim()
        )
        fireflyColor =
            style.getPropertyValue('--survey-firefly').trim() || '#c4aa7e'
        fireflyBright =
            style.getPropertyValue('--survey-firefly-bright').trim() ||
            '#e6cea5'
    }

    function measure() {
        const box = host.getBoundingClientRect()
        width = box.width
        height = box.height
        fitCanvas(canvas, ctx!, width, height)
        dots = isShallow
            ? buildShallowTerrainDots(width, height)
            : buildTerrainDots(width, height)
        lift = new Float32Array(dots.count)
        onLayout(width, height)
    }

    /** Paints one frame; true while the rise or a lift is still moving. */
    function draw(now: number): boolean {
        ctx!.clearRect(0, 0, width, height)
        if (!dots) return false
        const still = reduce.matches
        const elapsed = still ? Infinity : riseStart < 0 ? 0 : now - riseStart
        const rising = !isShallow && !still && riseStart >= 0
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
            const p = isShallow
                ? 1
                : riseStart < 0 && !still
                  ? 0
                  : riseProgress(elapsed, dots.delay[i])
            if (rising && p < 1) moving = true

            if (!still) {
                const target = pointer
                    ? liftAt(
                          Math.hypot(
                              dots.x[i] - pointer.x,
                              dots.y[i] - pointer.y
                          ),
                          isShallow ? SHALLOW_LIFT_RADIUS : undefined,
                          isShallow ? SHALLOW_LIFT_MAX : undefined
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

        const tSec = now / 1000
        const fireflies = isShallow ? SHALLOW_FIREFLIES : FIREFLIES
        for (const fly of fireflies) {
            const f = fireflyState(fly, width, height, tSec, still)
            ctx!.fillStyle = f.bright ? fireflyBright : fireflyColor
            ctx!.globalAlpha = f.alpha
            ctx!.fillRect(f.x, f.y, 2, 2)
        }

        ctx!.globalAlpha = 1
        settled = !moving
        return moving
    }

    function canAnimate() {
        return !reduce.matches && onScreen && !document.hidden
    }

    function frame(now: number) {
        raf = 0
        if (!canAnimate()) return
        if (settled && now - lastFireflyFrame < DOT_FRAME_MS) {
            raf = requestAnimationFrame(frame)
            return
        }
        lastFireflyFrame = now
        draw(now)
        if (canAnimate()) raf = requestAnimationFrame(frame)
    }

    function schedule() {
        if (!raf && canAnimate()) raf = requestAnimationFrame(frame)
    }

    function redraw() {
        cancelAnimationFrame(raf)
        raf = 0
        lastFireflyFrame = performance.now()
        draw(lastFireflyFrame)
        schedule()
    }

    function onPointerMove(e: PointerEvent) {
        if (reduce.matches) return
        const box = host.getBoundingClientRect()
        pointer = { x: e.clientX - box.left, y: e.clientY - box.top }
        settled = false
        schedule()
    }

    function onPointerLeave() {
        pointer = null
        settled = false
        schedule()
    }

    function onVisibilityChange() {
        if (!document.hidden && onScreen) schedule()
    }

    readColors()
    measure()
    redraw()

    const resize = new ResizeObserver(() => {
        measure()
        redraw()
    })
    resize.observe(host)

    let seen: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
        seen = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting
            if (onScreen) schedule()
        })
        seen.observe(host)
    }

    const offTheme = onThemeChange(() => {
        readColors()
        redraw()
    })
    reduce.addEventListener('change', redraw)
    document.addEventListener('visibilitychange', onVisibilityChange)
    host.addEventListener('pointermove', onPointerMove, { passive: true })
    host.addEventListener('pointerleave', onPointerLeave)

    return {
        rise() {
            if (riseStart >= 0) return
            riseStart = performance.now()
            settled = false
            redraw()
        },
        destroy() {
            cancelAnimationFrame(raf)
            resize.disconnect()
            seen?.disconnect()
            offTheme()
            reduce.removeEventListener('change', redraw)
            document.removeEventListener('visibilitychange', onVisibilityChange)
            host.removeEventListener('pointermove', onPointerMove)
            host.removeEventListener('pointerleave', onPointerLeave)
        },
    }
}
