import { describe, expect, it } from 'vitest'
import {
    coverRadius,
    pickSwapStyle,
    SWAP_STYLES,
    tileProgress,
} from './theme-swap'

describe('pickSwapStyle', () => {
    it('splits the random range between the two styles', () => {
        expect(pickSwapStyle(0)).toBe('circle')
        expect(pickSwapStyle(0.49)).toBe('circle')
        expect(pickSwapStyle(0.5)).toBe('tiles')
        expect(pickSwapStyle(0.999)).toBe('tiles')
    })

    it('stays in range at the edges', () => {
        expect(SWAP_STYLES).toContain(pickSwapStyle(1))
        expect(SWAP_STYLES).toContain(pickSwapStyle(-0.1))
    })
})

describe('coverRadius', () => {
    it('reaches the farthest corner', () => {
        expect(coverRadius(0, 0, 300, 400)).toBe(500)
        expect(coverRadius(300, 400, 300, 400)).toBe(500)
        expect(coverRadius(150, 200, 300, 400)).toBe(250)
    })
})

describe('tileProgress', () => {
    it('shows nothing at the start and everything at the end', () => {
        for (const d of [0, 0.3, 0.7, 1]) {
            expect(tileProgress(0, d)).toBe(0)
            expect(tileProgress(1, d)).toBe(1)
        }
    })

    it('turns near tiles before far ones', () => {
        expect(tileProgress(0.4, 0.1)).toBeGreaterThan(tileProgress(0.4, 0.5))
    })

    it('never goes backwards', () => {
        let last = 0
        for (let p = 0; p <= 1; p += 0.05) {
            const q = tileProgress(p, 0.6)
            expect(q).toBeGreaterThanOrEqual(last)
            last = q
        }
    })
})
