import { describe, expect, it } from 'vitest'
import {
    MAX_DOTS,
    VORTEX_LEVELS,
    buildVortex,
    diskRadius,
    mulberry32,
    orbitSpeed,
    textShade,
    vortexCount,
    vortexLayout,
} from './vortex'

const LANDSCAPE = vortexLayout(720, 450)
const PORTRAIT = vortexLayout(390, 844)

describe('mulberry32', () => {
    it('repeats for the same seed and differs for another', () => {
        const a = mulberry32(7)
        const b = mulberry32(7)
        const c = mulberry32(8)
        const first = [a(), a(), a()]
        expect([b(), b(), b()]).toEqual(first)
        expect([c(), c(), c()]).not.toEqual(first)
        for (const n of first) {
            expect(n).toBeGreaterThanOrEqual(0)
            expect(n).toBeLessThan(1)
        }
    })
})

describe('vortexLayout', () => {
    it('puts the hole high on the page, clear of the text block', () => {
        expect(LANDSCAPE.cy).toBeLessThan(450 * 0.45)
        expect(PORTRAIT.cy).toBeLessThan(844 * 0.4)
        expect(LANDSCAPE.cx).toBeGreaterThan(720 / 2)
    })

    it('scales the hole with the page and marks wide pages', () => {
        expect(LANDSCAPE.wide).toBe(true)
        expect(PORTRAIT.wide).toBe(false)
        expect(vortexLayout(1440, 900).rc).toBeGreaterThan(LANDSCAPE.rc)
    })
})

describe('vortexCount', () => {
    it('grows with the area and stops at the cap', () => {
        expect(vortexCount(720, 450)).toBeGreaterThan(vortexCount(390, 300))
        expect(vortexCount(4000, 3000)).toBe(MAX_DOTS)
    })
})

describe('buildVortex', () => {
    const field = buildVortex(LANDSCAPE)

    it('is the same field every time for a seed', () => {
        const again = buildVortex(LANDSCAPE)
        expect(Array.from(again.level.slice(0, 200))).toEqual(
            Array.from(field.level.slice(0, 200))
        )
        expect(Array.from(again.th.slice(0, 200))).toEqual(
            Array.from(field.th.slice(0, 200))
        )
        const other = buildVortex(LANDSCAPE, 9)
        expect(Array.from(other.th.slice(0, 200))).not.toEqual(
            Array.from(field.th.slice(0, 200))
        )
    })

    it('holds both disk dots and stars', () => {
        const stars = field.kind.reduce((n, k) => n + k, 0)
        expect(stars).toBeGreaterThan(field.count * 0.2)
        expect(stars).toBeLessThan(field.count * 0.4)
    })

    it('keeps every brightness step in range', () => {
        for (let i = 0; i < field.count; i++) {
            expect(field.level[i]).toBeGreaterThanOrEqual(0)
            expect(field.level[i]).toBeLessThan(VORTEX_LEVELS)
        }
    })

    it('keeps stars on screen and out of the hole', () => {
        for (let i = 0; i < field.count; i++) {
            if (!field.kind[i]) continue
            expect(field.sx[i]).toBeGreaterThanOrEqual(0)
            expect(field.sx[i]).toBeLessThanOrEqual(LANDSCAPE.width)
            expect(field.sy[i]).toBeGreaterThanOrEqual(0)
            expect(field.sy[i]).toBeLessThanOrEqual(LANDSCAPE.height)
            expect(
                diskRadius(LANDSCAPE, field.sx[i], field.sy[i])
            ).toBeGreaterThanOrEqual(LANDSCAPE.rc * 1.1)
        }
    })

    it('packs the bright dots into the ring around the hole', () => {
        const mean = (from: number, to: number) => {
            let sum = 0
            let n = 0
            for (let i = 0; i < field.count; i++) {
                if (field.kind[i]) continue
                const r = field.r[i] / LANDSCAPE.rc
                if (r < from || r >= to) continue
                sum += field.level[i]
                n++
            }
            return n ? sum / n : 0
        }
        expect(mean(1, 1.3)).toBeGreaterThan(mean(2.5, 20))
    })

    it('leaves the hole itself nearly empty', () => {
        let inside = 0
        let disk = 0
        for (let i = 0; i < field.count; i++) {
            if (field.kind[i]) continue
            disk++
            if (field.r[i] < LANDSCAPE.rc) inside++
        }
        expect(inside / disk).toBeLessThan(0.06)
    })
})

describe('textShade', () => {
    it('is clear above the text and strongest at its lower left', () => {
        expect(textShade(0.1, 0.2, true)).toBe(0)
        expect(textShade(0.9, 0.9, true)).toBe(0)
        expect(textShade(0.1, 0.9, true)).toBe(1)
        expect(textShade(0.1, 0.55, true)).toBeLessThan(
            textShade(0.1, 0.65, true)
        )
    })

    it('covers the full width on a narrow page', () => {
        expect(textShade(0.9, 0.9, false)).toBe(1)
        expect(textShade(0.9, 0.2, false)).toBe(0)
    })
})

describe('orbitSpeed', () => {
    it('turns the inner dots faster than the outer ones', () => {
        const rc = 100
        expect(orbitSpeed(rc, 110)).toBeGreaterThan(orbitSpeed(rc, 200))
        expect(orbitSpeed(rc, 200)).toBeGreaterThan(orbitSpeed(rc, 400))
    })

    it('stays finite at the hole', () => {
        expect(Number.isFinite(orbitSpeed(100, 0))).toBe(true)
    })
})
