import { describe, expect, it } from 'vitest'
import { nextFocusIndex } from './roving-focus'

describe('toolbar focus', () => {
    it('steps with any arrow and wraps', () => {
        expect(nextFocusIndex('ArrowRight', 0, 2, 'toolbar')).toBe(1)
        expect(nextFocusIndex('ArrowDown', 1, 2, 'toolbar')).toBe(0)
        expect(nextFocusIndex('ArrowLeft', 0, 2, 'toolbar')).toBe(1)
        expect(nextFocusIndex('ArrowUp', 1, 2, 'toolbar')).toBe(0)
    })

    it('does nothing until a button has focus, or for other keys', () => {
        expect(nextFocusIndex('ArrowRight', -1, 2, 'toolbar')).toBeNull()
        expect(nextFocusIndex('Home', 0, 2, 'toolbar')).toBeNull()
    })
})

describe('menu focus', () => {
    it('steps up and down with wrapping', () => {
        expect(nextFocusIndex('ArrowDown', 3, 4, 'menu')).toBe(0)
        expect(nextFocusIndex('ArrowUp', 0, 4, 'menu')).toBe(3)
    })

    it('jumps to either end', () => {
        expect(nextFocusIndex('Home', 2, 4, 'menu')).toBe(0)
        expect(nextFocusIndex('End', 0, 4, 'menu')).toBe(3)
    })

    it('ignores side arrows and empty menus', () => {
        expect(nextFocusIndex('ArrowRight', 0, 4, 'menu')).toBeNull()
        expect(nextFocusIndex('ArrowDown', 0, 0, 'menu')).toBeNull()
    })
})
