import { describe, expect, it } from 'vitest'
import {
    buildShallowTerrainDots,
    buildTerrainDots,
    CONTOUR_STEP,
    dotStyle,
    FIREFLIES,
    FIREFLY_COUNT,
    fireflyState,
    isContour,
    LIFT_MAX,
    LIFT_RADIUS,
    liftAt,
    pinSpots,
    project,
    riseProgress,
    RISE_MS,
    SHALLOW_FIREFLIES,
    SHALLOW_FIREFLY_COUNT,
    SWEEP_MS,
    terrainHeight,
    terrainLight,
} from './survey-terrain'

describe('Terrain', () => {
    it('is the same land on every load', () => {
        expect(terrainHeight(0.4, 0.22)).toBe(terrainHeight(0.4, 0.22))
        expect(buildTerrainDots(640, 336).count).toBe(
            buildTerrainDots(640, 336).count
        )
    })

    it('stands highest on its tallest hill', () => {
        expect(terrainHeight(0.4, 0.22)).toBeGreaterThan(0.9)
        expect(terrainHeight(0.5, 0.95)).toBeLessThan(0.4)
    })

    it('keeps light within 0..1', () => {
        for (let u = 0; u <= 1; u += 0.05)
            for (let v = 0; v <= 1; v += 0.05) {
                const light = terrainLight(u, v)
                expect(light).toBeGreaterThanOrEqual(0)
                expect(light).toBeLessThanOrEqual(1)
            }
    })

    it('draws every other contour level, never the ground level', () => {
        expect(isContour(2 * CONTOUR_STEP)).toBe(true)
        expect(isContour(CONTOUR_STEP)).toBe(false)
        expect(isContour(0)).toBe(false)
        expect(isContour(2 * CONTOUR_STEP + 0.05)).toBe(false)
    })

    it('sets nearer rows lower and wider, and lifts higher ground', () => {
        const far = project(0.9, 0.2, 0, 1000, 400)
        const near = project(0.9, 0.9, 0, 1000, 400)
        expect(near.y).toBeGreaterThan(far.y)
        expect(near.x - 500).toBeGreaterThan(far.x - 500)
        expect(project(0.5, 0.5, 0.5, 1000, 400).y).toBeLessThan(
            project(0.5, 0.5, 0, 1000, 400).y
        )
    })
})

describe('Terrain dots', () => {
    const dots = buildTerrainDots(1280, 448)

    it('fill the canvas without spilling over its sides', () => {
        expect(dots.count).toBeGreaterThan(5000)
        for (let i = 0; i < dots.count; i++) {
            expect(dots.x[i]).toBeGreaterThanOrEqual(-2)
            expect(dots.x[i]).toBeLessThanOrEqual(1282)
        }
    })

    it('are sorted by style, so each style is set once per frame', () => {
        let changes = 0
        for (let i = 1; i < dots.count; i++) {
            expect(dots.style[i]).toBeGreaterThanOrEqual(dots.style[i - 1])
            if (dots.style[i] !== dots.style[i - 1]) changes++
        }
        expect(changes).toBeLessThan(64)
    })

    it('decode into a tone, a size and a visible alpha', () => {
        for (const style of new Set(dots.style)) {
            const look = dotStyle(style)
            expect(['dot', 'ridge', 'contour', 'haze']).toContain(look.tone)
            expect([1, 2]).toContain(look.size)
            expect(look.alpha).toBeGreaterThan(0)
            expect(look.alpha).toBeLessThanOrEqual(1)
        }
    })

    it('scale with the canvas, so phones draw fewer', () => {
        expect(buildTerrainDots(375, 336).count).toBeLessThan(dots.count)
    })
})

describe('Motion', () => {
    it('rises each dot once, left of the sheet first', () => {
        expect(riseProgress(0, 0)).toBe(0)
        expect(riseProgress(RISE_MS, 0)).toBe(1)
        expect(riseProgress(RISE_MS / 2, 0)).toBeGreaterThan(0.5)
        expect(riseProgress(SWEEP_MS, 1)).toBe(0)
        expect(riseProgress(SWEEP_MS + RISE_MS, 1)).toBe(1)
    })

    it('lifts dots under the pointer most, and none beyond its reach', () => {
        expect(liftAt(0)).toBe(LIFT_MAX)
        expect(liftAt(LIFT_RADIUS / 2)).toBeLessThan(LIFT_MAX)
        expect(liftAt(LIFT_RADIUS)).toBe(0)
    })
})

describe('Pins', () => {
    const words = [300, 1200, 40, 800]
    const spots = pinSpots(words, 1280, 448)

    it('go oldest to newest from left to right', () => {
        for (let i = 1; i < spots.length; i++)
            expect(spots[i].x).toBeGreaterThan(spots[i - 1].x)
    })

    it('grow with the entry, and stay inside the sheet', () => {
        expect(spots[1].height).toBeGreaterThan(spots[3].height)
        expect(spots[3].height).toBeGreaterThan(spots[2].height)
        for (const spot of spots) {
            expect(spot.y - spot.height).toBeGreaterThanOrEqual(12)
            expect(spot.x).toBeGreaterThan(0)
            expect(spot.x).toBeLessThan(1280)
        }
    })

    it('stand in the far half, clear of the title block', () => {
        for (const spot of spots) expect(spot.y).toBeLessThan(448 * 0.66)
    })

    it('label toward the middle near the right edge', () => {
        expect(spots[0].side).toBe('right')
        expect(spots[3].side).toBe('left')
    })

    it('center a single entry and handle none', () => {
        expect(pinSpots([500], 1000, 400)[0].x).toBeCloseTo(500, 0)
        expect(pinSpots([], 1000, 400)).toEqual([])
    })
})

describe('Fireflies', () => {
    it('places FIREFLY_COUNT fireflies low in the valley', () => {
        expect(FIREFLIES).toHaveLength(FIREFLY_COUNT)
        for (const fly of FIREFLIES) {
            expect(fly.v).toBeGreaterThanOrEqual(0.6)
            expect(fly.u).toBeGreaterThan(0)
            expect(fly.u).toBeLessThan(1)
        }
    })

    it('keeps fireflies still and unpulsed when still is true', () => {
        const fly = FIREFLIES[0]
        const a = fireflyState(fly, 1000, 400, 0, true)
        const b = fireflyState(fly, 1000, 400, 12.5, true)
        expect(a).toEqual(b)
        expect(a.bright).toBe(false)
    })

    it('drifts within bounds and pulses brightness over time when animated', () => {
        const fly = FIREFLIES[1]
        const seen = new Set<boolean>()
        for (let t = 0; t <= 6; t += 0.4) {
            const frame = fireflyState(fly, 1000, 400, t, false)
            expect(frame.x).toBeGreaterThanOrEqual(0)
            expect(frame.x).toBeLessThanOrEqual(1000)
            expect(frame.y).toBeGreaterThan(200)
            expect(frame.y).toBeLessThan(400)
            seen.add(frame.bright)
        }
        expect(seen.has(true)).toBe(true)
        expect(seen.has(false)).toBe(true)
    })

    it('places SHALLOW_FIREFLY_COUNT fireflies low along the compact ridge', () => {
        expect(SHALLOW_FIREFLIES).toHaveLength(SHALLOW_FIREFLY_COUNT)
        for (const fly of SHALLOW_FIREFLIES) {
            expect(fly.v).toBeGreaterThanOrEqual(0.6)
            expect(fly.u).toBeGreaterThan(0)
            expect(fly.u).toBeLessThan(1)
        }
    })
})

describe('Shallow terrain dots', () => {
    const shallow = buildShallowTerrainDots(1280, 124)
    const full = buildTerrainDots(1280, 448)

    it('stays inside canvas bounds with fewer dots than the full valley', () => {
        expect(shallow.count).toBeGreaterThan(500)
        expect(shallow.count).toBeLessThan(full.count)
        for (let i = 0; i < shallow.count; i++) {
            expect(shallow.x[i]).toBeGreaterThanOrEqual(-2)
            expect(shallow.x[i]).toBeLessThanOrEqual(1282)
            expect(shallow.flatY[i]).toBe(shallow.y[i])
        }
    })

    it('stays sorted by style with valid tones, sizes, and alpha', () => {
        for (let i = 1; i < shallow.count; i++) {
            expect(shallow.style[i]).toBeGreaterThanOrEqual(
                shallow.style[i - 1]
            )
        }
        for (const style of new Set(shallow.style)) {
            const look = dotStyle(style)
            expect(['dot', 'ridge', 'contour', 'haze']).toContain(look.tone)
            expect([1, 2]).toContain(look.size)
            expect(look.alpha).toBeGreaterThan(0)
            expect(look.alpha).toBeLessThanOrEqual(1)
        }
    })
})
