'use client'

import { useEffect, useRef } from 'react'
import { DOT_FRAME_MS } from '@/lib/canvas/dot-field'
import { buildGalaxyPalette, type GalaxyPalette } from '@/lib/canvas/galaxy'
import {
    buildPageSky,
    pageSkyLayout,
    paintPageSky,
    type CelestialMark,
    type PageSkyField,
    type PageSkyLayout,
    type PageSkyVariant,
} from '@/lib/canvas/page-sky'
import { onThemeChange } from '@/lib/client/theme-change'

/**
 * Shallow night-sky backdrop for `PageHeader`: a soft CSS nebula whisper
 * behind a pixelated canvas of sparse twinkling stars and an optional
 * section-specific celestial mark (or a dimmer echo on `entry` headers).
 *
 * Updates at ~30fps only while on screen and visible; reduced motion draws
 * a single static frame.
 */
export function PageSky({
    mark = 'none',
    variant = 'page',
}: {
    mark?: CelestialMark
    variant?: PageSkyVariant
}) {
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
        let layout: PageSkyLayout = pageSkyLayout(1, 1, 1.5, variant)
        let field: PageSkyField = buildPageSky(layout, mark, undefined, variant)
        let raf = 0
        let start = 0
        let last = 0
        let onScreen = true

        function measure() {
            const rect = host!.getBoundingClientRect()
            if (rect.width < 2 || rect.height < 2) return
            const scale = rect.width >= 600 ? 2 : 1.5
            layout = pageSkyLayout(rect.width, rect.height, scale, variant)
            canvas!.width = layout.width
            canvas!.height = layout.height
            field = buildPageSky(layout, mark, undefined, variant)
        }

        function drawFrame(now: number) {
            if (!start) start = now
            last = now
            paintPageSky(ctx!, field, layout, palette, {
                t: (now - start) / 1000,
                still,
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

        measure()
        startLoop()

        document.addEventListener('visibilitychange', onVisibility)
        reduce.addEventListener('change', onMotionPreference)

        return () => {
            cancelAnimationFrame(raf)
            resize.disconnect()
            offTheme()
            seen.disconnect()
            document.removeEventListener('visibilitychange', onVisibility)
            reduce.removeEventListener('change', onMotionPreference)
        }
    }, [mark, variant])

    return (
        <>
            <div
                aria-hidden="true"
                className="page-header-nebula pointer-events-none absolute inset-0"
            />
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
            />
        </>
    )
}
