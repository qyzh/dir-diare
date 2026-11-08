'use client'

import { useRef } from 'react'
import { createDotFrame, paintDots } from '@/lib/canvas/dot-field'
import {
    DUNE_LEVELS,
    buildDunes,
    paintGate,
    placeDunes,
    type Rect,
} from '@/lib/canvas/dunes'
import { useDotCanvas, type DotScene } from './use-dot-canvas'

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
 * frames a second, so the cost stays flat. Where the dots go lives in
 * `lib/canvas/dunes.ts`.
 */

const STOPS = [0, 0.1, 0.22, 0.4, 0.55, 0.7, 0.85, 1].slice(0, DUNE_LEVELS)

function duneScene(): DotScene {
    let scale = 1
    let width = 1
    let height = 1
    let field = buildDunes(1, 1)
    let frame = createDotFrame(0, DUNE_LEVELS)
    // Pointer in canvas pixels; far off screen until it moves.
    const pointer = { x: -1e4, y: -1e4 }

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

    return {
        stops: STOPS,
        fill: 'window',
        build(w, h, s) {
            scale = s
            width = w
            height = h
            field = buildDunes(w, h)
            frame = createDotFrame(field.count, DUNE_LEVELS)
        },
        draw(ctx, { t, still }, colors) {
            const input = {
                width,
                height,
                t,
                still,
                pointer,
                ring: boxOf('[data-dune-ring]'),
                clear: boxOf('[data-dune-clear]'),
            }
            const gate = placeDunes(field, frame, input)
            paintDots(ctx, frame, colors, width, height)
            paintGate(ctx, colors, gate, input)
        },
        onPointerMove(e, s) {
            pointer.x = e.clientX / s
            pointer.y = e.clientY / s
        },
        onPointerLeave() {
            pointer.x = -1e4
            pointer.y = -1e4
        },
    }
}

export function DuneField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    useDotCanvas(canvasRef, duneScene)

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 h-full w-full [image-rendering:pixelated]"
        />
    )
}
