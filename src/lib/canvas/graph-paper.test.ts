import { describe, expect, it } from 'vitest'
import {
    cellsBetween,
    diamondRing,
    InkLayer,
    inkShade,
    Ripples,
} from './graph-paper'

function shades(layer: InkLayer, now: number) {
    const seen = new Map<number, number>()
    layer.paint(now, (key, shade) => seen.set(key, shade))
    return seen
}

describe('Ink drying', () => {
    it('steps from the brightest shade down to gone', () => {
        expect(inkShade(1)).toBe(3)
        expect(inkShade(0.5)).toBe(1)
        expect(inkShade(0.25)).toBe(0)
        expect(inkShade(0.2)).toBe(-1)
        expect(inkShade(0)).toBe(-1)
    })

    it('shows fresh ink brightest, dries it in steps and then forgets it', () => {
        const layer = new InkLayer()
        layer.add(7, 1, 1000, 0)
        const seen = [0, 300, 600, 900].map((t) => shades(layer, t).get(7))
        expect(seen[0]).toBe(3)
        for (let i = 1; i < seen.length; i++)
            expect(seen[i] ?? -1).toBeLessThanOrEqual(seen[i - 1]!)
        expect(shades(layer, 1000).size).toBe(0)
        expect(layer.size).toBe(0)
    })

    it('keeps stronger ink that is still drying instead of a weaker stroke', () => {
        const layer = new InkLayer()
        layer.add(1, 1, 1000, 0)
        layer.add(1, 0.3, 1000, 100)
        expect(shades(layer, 100).get(1)).toBe(3)
        // Once the first stroke has mostly dried, a new one replaces it.
        layer.add(1, 0.9, 1000, 900)
        expect(shades(layer, 900).get(1)).toBe(3)
    })
})

describe('Pointer strokes', () => {
    it('fills every cell between two positions, ending at the new one', () => {
        expect(cellsBetween({ col: 0, row: 0 }, { col: 3, row: 0 })).toEqual([
            { col: 1, row: 0 },
            { col: 2, row: 0 },
            { col: 3, row: 0 },
        ])
        const diagonal = cellsBetween({ col: 0, row: 0 }, { col: 4, row: 2 })
        expect(diagonal).toHaveLength(4)
        expect(diagonal.at(-1)).toEqual({ col: 4, row: 2 })
    })

    it('marks only the current cell without a previous position', () => {
        expect(cellsBetween(null, { col: 2, row: 5 })).toEqual([
            { col: 2, row: 5 },
        ])
        expect(cellsBetween({ col: 2, row: 5 }, { col: 2, row: 5 })).toEqual([
            { col: 2, row: 5 },
        ])
    })
})

describe('Ripples', () => {
    it('builds each ring from the cells at that Manhattan distance', () => {
        const ring = diamondRing(10, 10, 3)
        expect(ring).toHaveLength(12)
        for (const { col, row } of ring)
            expect(Math.abs(col - 10) + Math.abs(row - 10)).toBe(3)
        expect(new Set(ring.map((c) => `${c.col},${c.row}`)).size).toBe(12)
    })

    it('sends one ring per step, weaker outward, then finishes', () => {
        const ripples = new Ripples(3, 50)
        const inked: { ring: number; strength: number }[] = []
        const record = (cell: { col: number; row: number }, strength: number) =>
            inked.push({
                ring: Math.abs(cell.col) + Math.abs(cell.row),
                strength,
            })
        ripples.add({ col: 0, row: 0 }, 0)
        ripples.emit(60, record)
        expect(inked.every((i) => i.ring === 1)).toBe(true)
        ripples.emit(200, record)
        expect(new Set(inked.map((i) => i.ring))).toEqual(new Set([1, 2, 3]))
        const strength = (ring: number) =>
            inked.find((i) => i.ring === ring)!.strength
        expect(strength(1)).toBeGreaterThan(strength(3))
        expect(ripples.size).toBe(0)
    })
})
