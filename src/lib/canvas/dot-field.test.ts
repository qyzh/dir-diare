import { describe, expect, it } from 'vitest'
import {
    clearDotFrame,
    createDotFrame,
    gridScale,
    levelRamp,
    mulberry32,
    paintDots,
    placeDot,
} from './dot-field'

describe('mulberry32', () => {
    it('repeats for the same seed and differs for another', () => {
        const a = mulberry32(5)
        const b = mulberry32(5)
        const c = mulberry32(6)
        const first = [a(), a(), a()]
        expect([b(), b(), b()]).toEqual(first)
        expect([c(), c(), c()]).not.toEqual(first)
        for (const v of first) {
            expect(v).toBeGreaterThanOrEqual(0)
            expect(v).toBeLessThan(1)
        }
    })
})

describe('gridScale', () => {
    it('halves the grid on wide screens only', () => {
        expect(gridScale(1000)).toBe(1)
        expect(gridScale(1001)).toBe(2)
    })
})

describe('levelRamp', () => {
    it('steps from the background to the brightest ink', () => {
        expect(levelRamp('#000000', '#ffffff', [0, 0.5, 1])).toEqual([
            'rgb(0 0 0)',
            'rgb(128 128 128)',
            'rgb(255 255 255)',
        ])
    })
})

function fakeContext() {
    const calls: string[] = []
    const ctx = {
        fillStyle: '' as string | CanvasGradient | CanvasPattern,
        fillRect(x: number, y: number, w: number, h: number) {
            calls.push(`${String(ctx.fillStyle)} ${x},${y} ${w}x${h}`)
        },
    }
    return { ctx, calls }
}

describe('paintDots', () => {
    it('paints the background, then each level darkest first, rounding positions', () => {
        const frame = createDotFrame(4, 3)
        clearDotFrame(frame)
        placeDot(frame, 0, 1.6, 2.4, 1, 2)
        placeDot(frame, 1, 5, 5, 2, 1)
        placeDot(frame, 2, 9, 9, 1, 0)
        placeDot(frame, 3, 3, 3, 1, 2)
        const { ctx, calls } = fakeContext()
        paintDots(ctx, frame, ['bg', 'dim', 'bright'], 10, 8)
        expect(calls).toEqual([
            'bg 0,0 10x8',
            'dim 5,5 2x2',
            'bright 2,2 1x1',
            'bright 3,3 1x1',
        ])
    })

    it('forgets dots placed before the frame was cleared', () => {
        const frame = createDotFrame(1, 2)
        placeDot(frame, 0, 1, 1, 1, 1)
        clearDotFrame(frame)
        const { ctx, calls } = fakeContext()
        paintDots(ctx, frame, ['bg', 'ink'], 4, 4)
        expect(calls).toEqual(['bg 0,0 4x4'])
    })
})
