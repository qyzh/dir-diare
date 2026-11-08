import { describe, expect, it } from 'vitest'
import { createDotFrame } from './dot-field'
import {
    DUNE_LEVELS,
    MAX_DOTS,
    VALLEY_ROW,
    buildDunes,
    clearShade,
    duneCount,
    duneHeight,
    duneLight,
    duneScreenY,
    paintGate,
    placeDunes,
    pushAway,
    valleyY,
    type DuneFrameInput,
} from './dunes'

describe('duneCount', () => {
    it('grows with the area and stops at the cap', () => {
        expect(duneCount(720, 450)).toBeGreaterThan(duneCount(390, 300))
        expect(duneCount(4000, 3000)).toBe(MAX_DOTS)
    })
})

describe('buildDunes', () => {
    const field = buildDunes(720, 450)

    it('is the same field every time for a seed', () => {
        const again = buildDunes(720, 450)
        expect(Array.from(again.u.slice(0, 100))).toEqual(
            Array.from(field.u.slice(0, 100))
        )
        expect(Array.from(again.jitter.slice(0, 100))).toEqual(
            Array.from(field.jitter.slice(0, 100))
        )
        expect(Array.from(buildDunes(720, 450, 9).u.slice(0, 100))).not.toEqual(
            Array.from(field.u.slice(0, 100))
        )
    })

    it('holds mostly terrain with some stars', () => {
        const stars = field.star.reduce((n, k) => n + k, 0)
        expect(stars).toBeGreaterThan(field.count * 0.04)
        expect(stars).toBeLessThan(field.count * 0.11)
    })

    it('keeps stars on the canvas and in range', () => {
        for (let i = 0; i < field.count; i++) {
            if (!field.star[i]) continue
            expect(field.sx[i]).toBeGreaterThanOrEqual(0)
            expect(field.sx[i]).toBeLessThanOrEqual(720)
            expect(field.sy[i]).toBeGreaterThanOrEqual(0)
            expect(field.sy[i]).toBeLessThanOrEqual(450)
            expect(field.level[i]).toBeGreaterThanOrEqual(1)
            expect(field.level[i]).toBeLessThan(DUNE_LEVELS)
        }
    })

    it('spreads terrain dots across and down the whole scene', () => {
        for (let i = 0; i < field.count; i++) {
            if (field.star[i]) continue
            expect(Math.abs(field.u[i])).toBeLessThanOrEqual(1.15)
            expect(field.d[i]).toBeGreaterThanOrEqual(0)
            expect(field.d[i]).toBeLessThan(1)
        }
    })
})

describe('duneHeight', () => {
    it('is never negative and stays within a few units', () => {
        for (let u = -1.15; u <= 1.15; u += 0.1)
            for (let d = 0; d <= 1; d += 0.1) {
                const y = duneHeight(u, d, 3)
                expect(y).toBeGreaterThanOrEqual(0)
                expect(y).toBeLessThan(3)
            }
    })

    it('keeps the valley low and raises the ridges around it', () => {
        const mean = (points: [number, number][]) =>
            points.reduce((s, [u, d]) => s + duneHeight(u, d, 0), 0) /
            points.length
        const valley: [number, number][] = [
            [0, VALLEY_ROW],
            [0.1, VALLEY_ROW],
            [-0.1, VALLEY_ROW + 0.03],
        ]
        const ridges: [number, number][] = []
        for (let u = -1; u <= 1; u += 0.2)
            for (let d = 0.1; d <= 0.9; d += 0.2) {
                if (Math.hypot(u * 0.8, (d - VALLEY_ROW) * 1.5) > 0.8)
                    ridges.push([u, d])
            }
        expect(mean(valley)).toBeLessThan(0.12)
        expect(mean(ridges)).toBeGreaterThan(mean(valley) * 3)
    })

    it('slowly moves with time', () => {
        expect(duneHeight(0.7, 0.3, 0)).not.toBe(duneHeight(0.7, 0.3, 20))
        expect(duneHeight(0.7, 0.3, 4)).toBe(duneHeight(0.7, 0.3, 4))
    })
})

describe('duneLight', () => {
    it('lights ground that rises away from the viewer and darkens ground that falls away', () => {
        expect(duneLight(0.5, 0.6)).toBeGreaterThan(duneLight(0.5, 0.5))
        expect(duneLight(0.5, 0.5)).toBeGreaterThan(duneLight(0.5, 0.4))
    })

    it('stays between 0 and 1', () => {
        expect(duneLight(0, -5)).toBe(0)
        expect(duneLight(3, 9)).toBe(1)
    })
})

describe('duneScreenY', () => {
    it('puts far rows above near rows and lifts ridges upwards', () => {
        expect(duneScreenY(450, 0.2, 0)).toBeLessThan(duneScreenY(450, 0.8, 0))
        expect(duneScreenY(450, 0.5, 1)).toBeLessThan(duneScreenY(450, 0.5, 0))
    })

    it('places the valley in the upper half, clear of the text below it', () => {
        expect(valleyY(450)).toBeGreaterThan(450 * 0.2)
        expect(valleyY(450)).toBeLessThan(450 * 0.5)
        expect(valleyY(450)).toBe(duneScreenY(450, VALLEY_ROW, 0))
    })
})

describe('clearShade', () => {
    const rect = { left: 100, top: 200, right: 300, bottom: 260 }

    it('is full on the text, fades out and is gone past the margin', () => {
        expect(clearShade(200, 230, rect, 20)).toBe(1)
        expect(clearShade(310, 230, rect, 20)).toBeCloseTo(0.5, 5)
        expect(clearShade(330, 230, rect, 20)).toBe(0)
        expect(clearShade(200, 100, rect, 20)).toBe(0)
    })

    it('does nothing when the page has no text block to clear', () => {
        expect(clearShade(200, 230, null, 20)).toBe(0)
    })
})

describe('pushAway', () => {
    it('shoves a dot straight away from the pointer', () => {
        const p = pushAway(110, 100, 100, 100, 50, 20)
        expect(p.dx).toBeGreaterThan(0)
        expect(p.dy).toBeCloseTo(0, 5)
        expect(p.amount).toBeGreaterThan(0)
    })

    it('pushes the nearer dots harder and leaves the far ones alone', () => {
        const near = pushAway(105, 100, 100, 100, 50, 20).amount
        const far = pushAway(140, 100, 100, 100, 50, 20).amount
        expect(near).toBeGreaterThan(far)
        expect(pushAway(200, 100, 100, 100, 50, 20).amount).toBe(0)
    })

    it('ignores a pointer that is nowhere near and one exactly on the dot', () => {
        expect(pushAway(10, 10, -1e4, -1e4, 50, 20).amount).toBe(0)
        expect(pushAway(100, 100, 100, 100, 50, 20).amount).toBe(0)
    })
})

describe('placeDunes', () => {
    const width = 400
    const height = 300
    const field = buildDunes(width, height)
    const far = { x: -1e4, y: -1e4 }
    const base: DuneFrameInput = {
        width,
        height,
        t: 0,
        still: false,
        pointer: far,
        ring: null,
        clear: null,
    }
    const place = (input: Partial<DuneFrameInput>) => {
        const frame = createDotFrame(field.count, DUNE_LEVELS)
        const gate = placeDunes(field, frame, { ...base, ...input })
        const placed = Array.from(frame.counts).reduce((a, b) => a + b, 0)
        return { frame, gate, placed }
    }

    it('centres the gate on its ring, or high in the middle without one', () => {
        expect(place({}).gate).toEqual({ gx: 200, gy: 300 * 0.34 })
        const ring = { left: 90, top: 40, right: 110, bottom: 60 }
        expect(place({ ring }).gate).toEqual({ gx: 100, gy: 50 })
    })

    it('thins out shadowed ground, so not every dot is drawn', () => {
        const { placed } = place({})
        expect(placed).toBeGreaterThan(field.count * 0.2)
        expect(placed).toBeLessThan(field.count)
    })

    it('freezes time for a still frame', () => {
        const at = (t: number) =>
            Array.from(place({ t, still: true }).frame.counts)
        expect(at(12.5)).toEqual(at(0))
        expect(Array.from(place({ t: 12.5 }).frame.counts)).not.toEqual(at(0))
    })

    it('pushes dots away from the pointer, except in a still frame', () => {
        const pointer = { x: 200, y: 150 }
        const near = (frame: ReturnType<typeof place>['frame']) => {
            let n = 0
            for (let level = 0; level < DUNE_LEVELS; level++)
                for (let j = 0; j < frame.counts[level]; j++) {
                    const i = frame.buckets[level][j]
                    if (Math.hypot(frame.px[i] - 200, frame.py[i] - 150) < 8)
                        n++
                }
            return n
        }
        expect(near(place({ pointer }).frame)).toBeLessThan(
            near(place({}).frame)
        )
        expect(near(place({ pointer, still: true }).frame)).toBe(
            near(place({ still: true }).frame)
        )
    })

    it('thins and dims the dots over the text it keeps clear', () => {
        const clear = { left: 120, top: 100, right: 280, bottom: 200 }
        const inside = (frame: ReturnType<typeof place>['frame']) => {
            const levels: number[] = []
            for (let level = 0; level < DUNE_LEVELS; level++)
                for (let j = 0; j < frame.counts[level]; j++) {
                    const i = frame.buckets[level][j]
                    const x = frame.px[i]
                    const y = frame.py[i]
                    if (x > 140 && x < 260 && y > 120 && y < 180)
                        levels.push(level)
                }
            return levels
        }
        const open = inside(place({}).frame)
        const kept = inside(place({ clear }).frame)
        expect(kept.length).toBeLessThan(open.length)
        const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
        expect(mean(kept)).toBeLessThan(mean(open))
    })
})

describe('paintGate', () => {
    it('draws its rings around the gate centre, brightest ring in the top colour', () => {
        const colors = Array.from({ length: DUNE_LEVELS }, (_, i) => `c${i}`)
        const dots: { color: string; x: number; y: number }[] = []
        const ctx = {
            fillStyle: '' as string | CanvasGradient | CanvasPattern,
            fillRect(x: number, y: number) {
                dots.push({ color: String(ctx.fillStyle), x, y })
            },
        }
        paintGate(
            ctx,
            colors,
            { gx: 50, gy: 50 },
            {
                height: 400,
                t: 0,
                still: true,
                pointer: { x: -1e4, y: -1e4 },
            }
        )
        const ring = Math.round(Math.min(22, Math.max(12, 0.034 * 400)))
        const top = dots.filter((d) => d.color === `c${DUNE_LEVELS - 1}`)
        expect(top.length).toBe(Math.ceil(ring * 8))
        for (const d of top)
            expect(
                Math.abs(Math.hypot(d.x - 50, d.y - 50) - ring)
            ).toBeLessThan(1)
    })
})
