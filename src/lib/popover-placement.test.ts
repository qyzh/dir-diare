import { describe, it, expect } from 'vitest'
import { computeMenuPlacement, samePlacement } from './popover-placement'

// A 360x640 phone. The trigger sits at the left content edge (x=32),
// which is where the /n and /m share buttons live.
const PHONE = { width: 360, height: 640 }
const MENU = { width: 232, height: 220 }
const EDGE = { top: 300, left: 32, right: 102, bottom: 332 }

describe('computeMenuPlacement', () => {
    it('aligns to the trigger right edge on a wide viewport', () => {
        const p = computeMenuPlacement({
            trigger: { top: 300, left: 1000, right: 1070, bottom: 332 },
            menu: MENU,
            viewport: { width: 1440, height: 900 },
        })
        expect(p.align).toBe('end')
        expect(p.side).toBe('below')
        expect(p.left).toBe(1070 - MENU.width)
        expect(p.top).toBe(332 + 8)
    })

    it('keeps the panel inside the viewport', () => {
        const p = computeMenuPlacement({
            trigger: EDGE,
            menu: MENU,
            viewport: PHONE,
        })
        const right = p.left + MENU.width
        expect(p.left).toBeGreaterThanOrEqual(8)
        expect(right).toBeLessThanOrEqual(PHONE.width - 8)
    })

    it('falls back to the left edge when the right has no room', () => {
        const trigger = { top: 300, left: 200, right: 270, bottom: 332 }
        const p = computeMenuPlacement({
            trigger,
            menu: MENU,
            viewport: PHONE,
        })
        const right = p.left + MENU.width
        expect(p.align).toBe('start')
        expect(p.left).toBeLessThanOrEqual(trigger.left)
        expect(right).toBeLessThanOrEqual(PHONE.width - 8)
    })

    it('clamps when neither side fits', () => {
        const p = computeMenuPlacement({
            trigger: { top: 300, left: 60, right: 90, bottom: 332 },
            menu: MENU,
            viewport: { width: 240, height: 640 },
        })
        expect(p.align).toBe('start')
        expect(p.left).toBeGreaterThanOrEqual(8)
        expect(p.left + MENU.width).toBeLessThanOrEqual(240)
    })

    it('flips above the trigger when the bottom is tight', () => {
        const trigger = { top: 540, left: 32, right: 102, bottom: 572 }
        const p = computeMenuPlacement({
            trigger,
            menu: MENU,
            viewport: PHONE,
        })
        expect(p.side).toBe('above')
        expect(p.top).toBeLessThan(trigger.top)
        expect(p.top).toBeGreaterThanOrEqual(8)
    })

    it('caps the height on a short viewport', () => {
        const p = computeMenuPlacement({
            trigger: { top: 200, left: 32, right: 102, bottom: 232 },
            menu: MENU,
            viewport: { width: 360, height: 300 },
        })
        expect(p.maxHeight).toBeLessThan(MENU.height)
        expect(p.top + p.maxHeight).toBeLessThanOrEqual(300)
    })

    it('honours a custom gap and padding', () => {
        const p = computeMenuPlacement({
            trigger: EDGE,
            menu: MENU,
            viewport: PHONE,
            gap: 4,
            padding: 16,
        })
        expect(p.top).toBe(EDGE.bottom + 4)
        expect(p.maxHeight).toBe(PHONE.height - EDGE.bottom - 4)
    })
})

describe('samePlacement', () => {
    const placement = computeMenuPlacement({
        trigger: EDGE,
        menu: MENU,
        viewport: PHONE,
    })

    it('is false without a previous placement and true for an equal one', () => {
        expect(samePlacement(null, placement)).toBe(false)
        expect(samePlacement({ ...placement }, placement)).toBe(true)
    })

    it('is false when any field moves', () => {
        expect(
            samePlacement({ ...placement, top: placement.top + 1 }, placement)
        ).toBe(false)
        expect(
            samePlacement(
                {
                    ...placement,
                    side: placement.side === 'above' ? 'below' : 'above',
                },
                placement
            )
        ).toBe(false)
    })
})
