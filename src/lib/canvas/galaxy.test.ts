import { describe, expect, it, vi } from 'vitest'
import {
    GALAXY_LEVELS,
    METEOR_PERIOD_S,
    SPARKLE_COUNT,
    buildGalaxy,
    buildGalaxyPalette,
    easeParallax,
    galaxyLayout,
    meteorState,
    orbitSpeed,
    paintGalaxy,
    textZoneShade,
} from './galaxy'

const DESKTOP = galaxyLayout(1120, 260, 2)
const MOBILE = galaxyLayout(390, 230, 1.5)

describe('galaxyLayout', () => {
    it('anchors the spiral upper-right clear of text on wide and narrow viewports', () => {
        expect(DESKTOP.wide).toBe(true)
        expect(DESKTOP.cx).toBeGreaterThan(DESKTOP.width / 2)
        expect(DESKTOP.cy).toBeLessThan(DESKTOP.height * 0.45)

        expect(MOBILE.wide).toBe(false)
        expect(MOBILE.cx).toBeGreaterThan(MOBILE.width * 0.7)
        expect(MOBILE.cy).toBeLessThan(MOBILE.height * 0.45)
    })
})

describe('buildGalaxy', () => {
    const field = buildGalaxy(DESKTOP)

    it('is deterministic for a given seed and varies across seeds', () => {
        const again = buildGalaxy(DESKTOP)
        expect(Array.from(again.bx.slice(0, field.bandCount))).toEqual(
            Array.from(field.bx.slice(0, field.bandCount))
        )
        expect(Array.from(again.sth.slice(0, 100))).toEqual(
            Array.from(field.sth.slice(0, 100))
        )

        const other = buildGalaxy(DESKTOP, 99)
        expect(Array.from(other.sth.slice(0, 100))).not.toEqual(
            Array.from(field.sth.slice(0, 100))
        )
    })

    it('keeps every band and spiral brightness level within range', () => {
        for (let i = 0; i < field.bandCount; i++) {
            expect(field.bLevel[i]).toBeGreaterThanOrEqual(1)
            expect(field.bLevel[i]).toBeLessThan(GALAXY_LEVELS)
        }
        for (let i = 0; i < field.spiralCount; i++) {
            expect(field.sLevel[i]).toBeGreaterThanOrEqual(1)
            expect(field.sLevel[i]).toBeLessThan(GALAXY_LEVELS)
        }
    })

    it('bounds spiral radii to maxSpiralR and places SPARKLE_COUNT sparkles inside canvas', () => {
        for (let i = 0; i < field.spiralCount; i++) {
            expect(field.sr[i]).toBeGreaterThan(0)
            expect(field.sr[i]).toBeLessThanOrEqual(DESKTOP.maxSpiralR)
        }
        expect(field.sparkleCount).toBe(SPARKLE_COUNT)
        for (let i = 0; i < field.sparkleCount; i++) {
            expect(field.kx[i]).toBeGreaterThanOrEqual(0)
            expect(field.kx[i]).toBeLessThanOrEqual(DESKTOP.width)
            expect(field.ky[i]).toBeGreaterThanOrEqual(0)
            expect(field.ky[i]).toBeLessThanOrEqual(DESKTOP.height)
        }
    })
})

describe('textZoneShade', () => {
    it('is 0 in upper-right sky and 1 in the lower-left reading area', () => {
        expect(textZoneShade(0.8, 0.2, true)).toBe(0)
        expect(textZoneShade(0.2, 0.8, true)).toBe(1)
        expect(textZoneShade(0.9, 0.8, true)).toBe(0)
    })

    it('covers the full width on narrow viewports', () => {
        expect(textZoneShade(0.9, 0.8, false)).toBe(1)
        expect(textZoneShade(0.9, 0.2, false)).toBe(0)
    })
})

describe('orbitSpeed and easeParallax', () => {
    it('turns inner spiral dots faster and stays finite at zero radius', () => {
        const rc = 20
        expect(orbitSpeed(rc, 10)).toBeGreaterThan(orbitSpeed(rc, 30))
        expect(orbitSpeed(rc, 30)).toBeGreaterThan(orbitSpeed(rc, 60))
        expect(Number.isFinite(orbitSpeed(rc, 0))).toBe(true)
    })

    it('moves towards the target without overshooting', () => {
        const step = easeParallax(0, 6, 0.05)
        expect(step).toBeGreaterThan(0)
        expect(step).toBeLessThan(6)
        expect(easeParallax(3, 3, 0.1)).toBe(3)
    })
})

describe('meteorState', () => {
    it('returns null when still or outside the active window', () => {
        expect(meteorState(0.2, 560, 130, true)).toBeNull()
        expect(meteorState(2.5, 560, 130, false)).toBeNull()
        expect(meteorState(METEOR_PERIOD_S + 2, 560, 130, false)).toBeNull()
    })

    it('returns in-bounds coordinates during the active window', () => {
        const pos = meteorState(0.3, 560, 130, false)
        expect(pos).not.toBeNull()
        expect(pos!.x).toBeGreaterThan(0)
        expect(pos!.x).toBeLessThan(560)
        expect(pos!.y).toBeGreaterThan(0)
        expect(pos!.y).toBeLessThan(130)
    })
})

describe('buildGalaxyPalette and paintGalaxy', () => {
    const palette = buildGalaxyPalette({
        bg: '#151515',
        dim: '#8c8984',
        mid: '#aaa7a2',
        bright: '#ebe7e2',
        accentDim: '#917d5a',
        accent: '#c4aa7e',
        accentBright: '#e6cea5',
    })

    it('builds a GALAXY_LEVELS ramp', () => {
        expect(palette.ramp).toHaveLength(GALAXY_LEVELS)
        expect(palette.ramp[0]).toBe('#151515')
        expect(palette.ramp[GALAXY_LEVELS - 1]).toBe('#e6cea5')
    })

    it('clears transparently and paints dots onto the canvas context', () => {
        const field = buildGalaxy(DESKTOP)
        const ctx = {
            clearRect: vi.fn(),
            fillStyle: '',
            fillRect: vi.fn(),
        }
        paintGalaxy(ctx, field, DESKTOP, palette, {
            t: 0.25,
            still: false,
            offset: { x: 0, y: 0 },
        })
        expect(ctx.clearRect).toHaveBeenCalledWith(
            0,
            0,
            DESKTOP.width,
            DESKTOP.height
        )
        expect(ctx.fillRect).toHaveBeenCalled()
    })
})
