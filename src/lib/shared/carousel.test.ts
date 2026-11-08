import { describe, expect, it } from 'vitest'
import { ringOffset, wrapIndex } from './carousel'

describe('wrapIndex', () => {
    it('wraps both ways', () => {
        expect(wrapIndex(3, 3)).toBe(0)
        expect(wrapIndex(-1, 3)).toBe(2)
        expect(wrapIndex(-4, 3)).toBe(2)
        expect(wrapIndex(1, 3)).toBe(1)
    })
})

describe('ringOffset', () => {
    it('puts both neighbours beside the centre in a ring of three', () => {
        expect([0, 1, 2].map((i) => ringOffset(i, 0, 3))).toEqual([0, 1, -1])
        expect([0, 1, 2].map((i) => ringOffset(i, 2, 3))).toEqual([1, -1, 0])
    })

    it('sends the opposite item right when the count is even', () => {
        expect([0, 1, 2, 3].map((i) => ringOffset(i, 0, 4))).toEqual([
            0, 1, 2, -1,
        ])
    })

    it('handles a single item', () => {
        expect(ringOffset(0, 0, 1)).toBe(0)
    })
})
