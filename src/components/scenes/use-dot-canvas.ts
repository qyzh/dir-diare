'use client'

import { type RefObject, useEffect } from 'react'
import { DOT_FRAME_MS, gridScale, levelRamp } from '@/lib/canvas/dot-field'
import { onThemeChange } from '@/lib/client/theme-change'

/** One frame's clock: seconds since the animation (re)started and since the last frame. */
export interface DotClock {
    t: number
    /** Seconds since the previous frame, at most 0.1. */
    dt: number
    /** Reduced motion: draw one still frame that does not depend on time. */
    still: boolean
}

/**
 * A stippled scene the hook runs. A factory creates it once per mount, so its
 * fields and buffers live in the factory's closure.
 */
export interface DotScene {
    /** Brightness stops from the page background (0) to the brightest ink (1). */
    stops: readonly number[]
    /** The canvas fills its positioned parent, or the whole window. */
    fill: 'parent' | 'window'
    /** Rebuild for a canvas of `width` × `height` canvas pixels. */
    build: (width: number, height: number, scale: number) => void
    draw: (
        ctx: CanvasRenderingContext2D,
        clock: DotClock,
        colors: readonly string[]
    ) => void
    onPointerMove?: (e: PointerEvent, scale: number) => void
    onPointerLeave?: () => void
}

/**
 * Runs a stippled canvas scene: sizes the canvas on a coarser grid for wide
 * screens, reads the brightness ramp from the theme, draws at about 30 frames
 * a second (one still frame with reduced motion), and rebuilds on resize.
 */
export function useDotCanvas(
    canvasRef: RefObject<HTMLCanvasElement | null>,
    createScene: () => DotScene
) {
    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        const host = canvas?.parentElement
        if (!canvas || !ctx || !host) return
        const scene = createScene()

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        const style = getComputedStyle(document.documentElement)
        const read = (name: string, fallback: string) =>
            style.getPropertyValue(name).trim() || fallback
        const readColors = () =>
            levelRamp(
                read('--color-bg', '#151515'),
                read('--color-text-bright', '#ebe7e2'),
                scene.stops
            )
        let colors = readColors()

        let scale = 1
        let raf = 0
        let start = 0
        let last = 0

        function build() {
            const css =
                scene.fill === 'parent'
                    ? host!.getBoundingClientRect()
                    : { width: window.innerWidth, height: window.innerHeight }
            scale = gridScale(css.width)
            const width = Math.max(1, Math.ceil(css.width / scale))
            const height = Math.max(1, Math.ceil(css.height / scale))
            canvas!.width = width
            canvas!.height = height
            scene.build(width, height, scale)
        }

        function draw(now: number, still: boolean) {
            if (!start) start = now
            const t = (now - start) / 1000
            const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
            last = now
            scene.draw(ctx!, { t, dt, still }, colors)
        }

        function tick(now: number) {
            raf = requestAnimationFrame(tick)
            if (now - last < DOT_FRAME_MS) return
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

        const rebuild = () => {
            build()
            run()
        }
        const onPointerMove = (e: PointerEvent) =>
            scene.onPointerMove?.(e, scale)
        const onPointerLeave = () => scene.onPointerLeave?.()

        build()
        run()

        const observer =
            scene.fill === 'parent' ? new ResizeObserver(rebuild) : null
        if (observer) observer.observe(host)
        else window.addEventListener('resize', rebuild)
        reduce.addEventListener('change', run)
        const offTheme = onThemeChange(() => {
            colors = readColors()
            run()
        })
        window.addEventListener('pointermove', onPointerMove, { passive: true })
        if (scene.onPointerLeave)
            document.addEventListener('pointerleave', onPointerLeave)

        return () => {
            cancelAnimationFrame(raf)
            if (observer) observer.disconnect()
            else window.removeEventListener('resize', rebuild)
            reduce.removeEventListener('change', run)
            offTheme()
            window.removeEventListener('pointermove', onPointerMove)
            document.removeEventListener('pointerleave', onPointerLeave)
        }
        // The scene factory runs once per mount by design.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canvasRef])
}
