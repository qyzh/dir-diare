import { describe, expect, it } from 'vitest'
import { printTimings } from './use-toc-print'

describe('printTimings', () => {
    it('staggers rows by 55ms and sizes open and close by row count', () => {
        const t = printTimings([10, 20, 5])
        expect(t.rows).toBe(3)
        expect(t.rowDelays).toEqual([0, 55, 110])
        expect(t.openDuration).toBe(165)
        expect(t.closeDuration).toBe(75)
        expect(t.caretDuration).toBe(165 + 700)
    })

    it('types at 11ms per character and caps long headings', () => {
        const t = printTimings([10, 100])
        expect(t.typeDurations).toEqual([110, 320])
    })

    it('caps typing steps at 30 and never goes below one', () => {
        const t = printTimings([0, 12, 80])
        expect(t.typeSteps).toEqual([1, 12, 30])
        expect(t.typeDurations[0]).toBe(1)
    })

    it('handles an empty list', () => {
        const t = printTimings([])
        expect(t.rows).toBe(0)
        expect(t.openDuration).toBe(0)
    })
})
