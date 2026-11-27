'use client'

import { useEffect, useRef } from 'react'
import { DOT_FRAME_MS } from '@/lib/canvas/dot-field'
import {
    buildGalaxy,
    buildGalaxyPalette,
    easeParallax,
    galaxyLayout,
    paintGalaxy,
    type GalaxyField,
    type GalaxyLayout,
    type GalaxyPalette,
} from '@/lib/canvas/galaxy'
import { onThemeChange } from '@/lib/client/theme-change'

/**
 * Combined galaxy backdrop for the home hero: a soft CSS nebula wash beneath a
 * pixelated canvas holding the diagonal Milky Way band, an orbiting tilted
 * spiral galaxy, 4 pixel sparkles, and an occasional meteor.
 *
 * Updates at ~30fps only while on screen and visible; reduced motion draws one
 * static frame with no parallax or nebula animation.
 */
export function GalaxyField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        const host = canvas?.parentElement
        if (!canvas || !ctx || !host) return

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        let still = reduce.matches

        const readColors = (): GalaxyPalette => {
            const style = getComputedStyle(document.documentElement)
            const read = (name: string, fallback: string) =>
                style.getPropertyValue(name).trim() || fallback
            return buildGalaxyPalette({
                bg: read('--color-bg', '#151515'),
                dim: read('--color-text-dim', '#8c8984'),
                mid: read('--color-text-mid', '#aaa7a2'),
                bright: read('--color-text-bright', '#ebe7e2'),
                accentDim: read('--color-accent-dim', '#917d5a'),
                accent: read('--color-accent', '#c4aa7e'),
                accentBright: read('--color-accent-bright', '#e6cea5'),
            })
        }

        let palette = readColors()
        let layout: GalaxyLayout = galaxyLayout(1, 1, 1.5)
        let field: GalaxyField = buildGalaxy(layout)

        const target = { x: 0, y: 0 }
        const offset = { x: 0, y: 0 }
        let raf = 0
        let start = 0
        let last = 0
        let onScreen = true

        function measure() {
            const rect = host!.getBoundingClientRect()
            if (rect.width < 2 || rect.height < 2) return
            const scale = rect.width >= 600 ? 2 : 1.5
            layout = galaxyLayout(rect.width, rect.height, scale)
            canvas!.width = layout.width
            canvas!.height = layout.height
            field = buildGalaxy(layout)
        }

        function drawFrame(now: number) {
            if (!start) start = now
            const t = (now - start) / 1000
            const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
            last = now

            if (!still) {
                offset.x = easeParallax(offset.x, target.x, dt)
                offset.y = easeParallax(offset.y, target.y, dt)
            }

            paintGalaxy(ctx!, field, layout, palette, {
                t,
                still,
                offset,
            })
        }

        function tick(now: number) {
            raf = 0
            if (still || !onScreen || document.hidden) return
            raf = requestAnimationFrame(tick)
            if (now - last < DOT_FRAME_MS) return
            drawFrame(now)
        }

        function startLoop() {
            cancelAnimationFrame(raf)
            raf = 0
            if (still) {
                offset.x = 0
                offset.y = 0
                drawFrame(performance.now())
                return
            }
            if (onScreen && !document.hidden) {
                start = 0
                last = 0
                drawFrame(performance.now())
                raf = requestAnimationFrame(tick)
            }
        }

        const resize = new ResizeObserver(() => {
            measure()
            startLoop()
        })
        resize.observe(host)

        const offTheme = onThemeChange(() => {
            palette = readColors()
            drawFrame(performance.now())
        })

        const seen = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting
            if (onScreen && !still && !raf) startLoop()
        })
        seen.observe(host)

        const onVisibility = () => {
            if (!document.hidden && onScreen && !still && !raf) startLoop()
        }

        const onMotionPreference = () => {
            still = reduce.matches
            startLoop()
        }

        const onPointerMove = (e: PointerEvent) => {
            if (still) return
            const rect = host.getBoundingClientRect()
            const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5
            const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5
            target.x = nx * 6
            target.y = ny * 4
        }

        const onPointerLeave = () => {
            target.x = 0
            target.y = 0
        }

        measure()
        startLoop()

        document.addEventListener('visibilitychange', onVisibility)
        reduce.addEventListener('change', onMotionPreference)
        window.addEventListener('pointermove', onPointerMove, { passive: true })
        document.addEventListener('pointerleave', onPointerLeave)

        return () => {
            cancelAnimationFrame(raf)
            resize.disconnect()
            offTheme()
            seen.disconnect()
            document.removeEventListener('visibilitychange', onVisibility)
            reduce.removeEventListener('change', onMotionPreference)
            window.removeEventListener('pointermove', onPointerMove)
            document.removeEventListener('pointerleave', onPointerLeave)
        }
    }, [])

    return (
        <>
            <div
                aria-hidden="true"
                className="home-hero-nebula pointer-events-none absolute inset-0"
            />
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
            />
        </>
    )
}
