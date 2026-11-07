'use client'

import { useRef } from 'react'
import { createDotFrame, paintDots } from '@/lib/canvas/dot-field'
import {
    VORTEX_LEVELS,
    buildVortex,
    easeOffset,
    placeVortex,
    vortexLayout,
} from '@/lib/canvas/vortex'
import { useDotCanvas, type DotScene } from './use-dot-canvas'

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
 * frames a second, since nothing here moves fast. Where the dots go lives in
 * `lib/canvas/vortex.ts`.
 */

const STOPS = [0, 0.14, 0.3, 0.5, 0.66, 0.84, 1].slice(0, VORTEX_LEVELS)

function vortexScene(): DotScene {
    let width = 0
    let height = 0
    let layout = vortexLayout(1, 1)
    let field = buildVortex(layout)
    let frame = createDotFrame(0, VORTEX_LEVELS)
    // Pointer, as -0.5..0.5 across the window, and the eased offset.
    const target = { x: 0, y: 0 }
    const offset = { x: 0, y: 0 }

    return {
        stops: STOPS,
        fill: 'parent',
        build(w, h) {
            width = w
            height = h
            layout = vortexLayout(w, h)
            field = buildVortex(layout)
            frame = createDotFrame(field.count, VORTEX_LEVELS)
        },
        draw(ctx, { t, dt, still }, colors) {
            if (!still) {
                offset.x = easeOffset(offset.x, target.x * 0.035 * width, dt)
                offset.y = easeOffset(offset.y, target.y * 0.035 * height, dt)
            }
            placeVortex(field, layout, frame, {
                width,
                height,
                t,
                still,
                offset,
            })
            paintDots(ctx, frame, colors, width, height)
        },
        onPointerMove(e) {
            target.x = e.clientX / window.innerWidth - 0.5
            target.y = e.clientY / window.innerHeight - 0.5
        },
    }
}

export function VortexField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    useDotCanvas(canvasRef, vortexScene)

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full [image-rendering:pixelated]"
        />
    )
}
