import { describe, expect, it, vi } from 'vitest'
import { buildGalaxyPalette, GALAXY_LEVELS } from './galaxy'
import {
    CELESTIAL_MARKS,
    buildPageSky,
    pageSkyLayout,
    pageSkyTextShade,
    paintPageSky,
} from './page-sky'

const DESKTOP = pageSkyLayout(1120, 220, 2)
const MOBILE = pageSkyLayout(390, 190, 1.5)

describe('pageSkyLayout', () => {
    it('anchors marks upper-right clear of title on wide and narrow viewports', () => {
        expect(DESKTOP.wide).toBe(true)
        expect(DESKTOP.cx).toBeGreaterThan(DESKTOP.width / 2)
        expect(DESKTOP.cy).toBeLessThan(DESKTOP.height * 0.5)

        expect(MOBILE.wide).toBe(false)
        expect(MOBILE.cx).toBeGreaterThan(MOBILE.width * 0.75)
        expect(MOBILE.cy).toBeLessThan(MOBILE.height * 0.5)
    })

    it('uses a smaller echo scale for entry headers', () => {
        const entryDesktop = pageSkyLayout(1120, 220, 2, 'entry')
        const entryMobile = pageSkyLayout(390, 190, 1.5, 'entry')
        expect(entryDesktop.rBase).toBeLessThan(DESKTOP.rBase)
        expect(entryMobile.rBase).toBeLessThan(MOBILE.rBase)
    })
})

describe('pageSkyTextShade', () => {
    it('is 0 in upper-right sky and 1 over lower-left text', () => {
        expect(pageSkyTextShade(0.8, 0.2, true)).toBe(0)
        expect(pageSkyTextShade(0.2, 0.8, true)).toBe(1)
        expect(pageSkyTextShade(0.9, 0.8, true)).toBe(0)
    })

    it('covers full width on narrow viewports', () => {
        expect(pageSkyTextShade(0.9, 0.8, false)).toBe(1)
        expect(pageSkyTextShade(0.9, 0.2, false)).toBe(0)
    })
})

describe('buildPageSky', () => {
    it('is deterministic per mark and seed', () => {
        const a = buildPageSky(DESKTOP, 'moon')
        const b = buildPageSky(DESKTOP, 'moon')
        expect(Array.from(a.sx)).toEqual(Array.from(b.sx))
        expect(Array.from(a.mx)).toEqual(Array.from(b.mx))

        const other = buildPageSky(DESKTOP, 'moon', 999)
        expect(Array.from(other.sx)).not.toEqual(Array.from(a.sx))
    })

    it('keeps star and mark brightness steps within range for every mark', () => {
        for (const mark of CELESTIAL_MARKS) {
            const field = buildPageSky(DESKTOP, mark)
            for (let i = 0; i < field.starCount; i++) {
                expect(field.sLevel[i]).toBeGreaterThanOrEqual(1)
                expect(field.sLevel[i]).toBeLessThan(GALAXY_LEVELS)
            }
            for (let i = 0; i < field.markCount; i++) {
                expect(field.mLevel[i]).toBeGreaterThanOrEqual(1)
                expect(field.mLevel[i]).toBeLessThan(GALAXY_LEVELS)
            }
        }
    })

    it('builds distinct mark geometry per variant', () => {
        expect(buildPageSky(DESKTOP, 'moon').markCount).toBeGreaterThan(0)
        expect(buildPageSky(DESKTOP, 'planet').markCount).toBeGreaterThan(150)
        expect(buildPageSky(DESKTOP, 'cluster').markCount).toBe(220)
        expect(
            buildPageSky(DESKTOP, 'constellation').constellation
        ).not.toBeNull()
        expect(buildPageSky(DESKTOP, 'polaris').markCount).toBe(110)
        expect(buildPageSky(DESKTOP, 'none').markCount).toBe(0)
    })

    it('builds dimmer echo moon and planet marks for entry headers', () => {
        const entryLayout = pageSkyLayout(1120, 220, 2, 'entry')
        for (const mark of ['moon', 'planet'] as const) {
            const field = buildPageSky(entryLayout, mark, undefined, 'entry')
            expect(field.variant).toBe('entry')
            expect(field.markCount).toBeGreaterThan(0)
            for (let i = 0; i < field.markCount; i++) {
                expect(field.mLevel[i]).toBeGreaterThanOrEqual(2)
                expect(field.mLevel[i]).toBeLessThanOrEqual(4)
                expect(field.mBig[i]).toBe(1)
            }
        }
    })
})

describe('paintPageSky', () => {
    const palette = buildGalaxyPalette({
        bg: '#151515',
        dim: '#8c8984',
        mid: '#aaa7a2',
        bright: '#ebe7e2',
        accentDim: '#917d5a',
        accent: '#c4aa7e',
        accentBright: '#e6cea5',
    })

    it('clears transparently and renders every celestial mark without errors', () => {
        for (const mark of CELESTIAL_MARKS) {
            const field = buildPageSky(DESKTOP, mark)
            const ctx = {
                clearRect: vi.fn(),
                fillStyle: '',
                fillRect: vi.fn(),
                strokeStyle: '',
                lineWidth: 1,
                setLineDash: vi.fn(),
                beginPath: vi.fn(),
                moveTo: vi.fn(),
                lineTo: vi.fn(),
                stroke: vi.fn(),
            }
            paintPageSky(ctx, field, DESKTOP, palette, {
                t: 0.5,
                still: false,
            })
            expect(ctx.clearRect).toHaveBeenCalledWith(
                0,
                0,
                DESKTOP.width,
                DESKTOP.height
            )
            expect(ctx.fillRect).toHaveBeenCalled()
            if (mark === 'constellation') {
                expect(ctx.stroke).toHaveBeenCalled()
            }
        }
    })

    it('renders entry echo marks without errors', () => {
        const entryLayout = pageSkyLayout(1120, 220, 2, 'entry')
        for (const mark of ['moon', 'planet'] as const) {
            const field = buildPageSky(entryLayout, mark, undefined, 'entry')
            const ctx = {
                clearRect: vi.fn(),
                fillStyle: '',
                fillRect: vi.fn(),
                strokeStyle: '',
                lineWidth: 1,
                setLineDash: vi.fn(),
                beginPath: vi.fn(),
                moveTo: vi.fn(),
                lineTo: vi.fn(),
                stroke: vi.fn(),
            }
            paintPageSky(ctx, field, entryLayout, palette, {
                t: 0.5,
                still: false,
            })
            expect(ctx.clearRect).toHaveBeenCalledWith(
                0,
                0,
                entryLayout.width,
                entryLayout.height
            )
            expect(ctx.fillRect).toHaveBeenCalled()
        }
    })
})
