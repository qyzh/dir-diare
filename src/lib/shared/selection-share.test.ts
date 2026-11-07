import { describe, it, expect } from 'vitest'
import {
    MAX_SELECTION_LENGTH,
    MIN_SELECTION_LENGTH,
    anchorInView,
    sameSelection,
    pointerOffset,
    shareableSelection,
} from './selection-share'

const PASSAGE = 'A passage that is long enough to be worth sharing as a quote.'

describe('shareableSelection', () => {
    it('returns the passage on one line', () => {
        expect(shareableSelection(`  ${PASSAGE}  `)).toBe(PASSAGE)
        expect(
            shareableSelection(
                'First paragraph ends here.\n\nSecond one starts here and runs on.'
            )
        ).toBe('First paragraph ends here. Second one starts here and runs on.')
    })

    it('rejects a passage that is too short to quote', () => {
        expect(shareableSelection('too short')).toBeNull()
        expect(shareableSelection('x'.repeat(MIN_SELECTION_LENGTH - 1))).toBe(
            null
        )
        expect(shareableSelection('x'.repeat(MIN_SELECTION_LENGTH))).not.toBe(
            null
        )
    })

    it('does not count padding or blank lines towards the length', () => {
        const padded = `${' \n'.repeat(40)}short${' \n'.repeat(40)}`
        expect(shareableSelection(padded)).toBeNull()
    })

    it('rejects a passage that is too long to share', () => {
        expect(shareableSelection('x'.repeat(MAX_SELECTION_LENGTH))).not.toBe(
            null
        )
        expect(
            shareableSelection('x'.repeat(MAX_SELECTION_LENGTH + 1))
        ).toBeNull()
    })
})

describe('pointerOffset', () => {
    it('points at the end of the passage', () => {
        expect(pointerOffset(300, 200, 180)).toBe(100)
    })

    it('stays clear of the corners', () => {
        expect(pointerOffset(205, 200, 180)).toBe(14)
        expect(pointerOffset(500, 200, 180)).toBe(166)
    })

    it('centres a menu narrower than its insets', () => {
        expect(pointerOffset(210, 200, 20)).toBe(14)
    })
})

describe('anchorInView', () => {
    const viewport = { width: 390, height: 800 }
    const line = (top: number) => ({
        top,
        bottom: top + 24,
        left: 20,
        right: 200,
    })

    it('keeps the menu while the anchor line is on screen', () => {
        expect(anchorInView(line(300), viewport)).toBe(true)
        expect(anchorInView(line(-10), viewport)).toBe(true)
        expect(anchorInView(line(790), viewport)).toBe(true)
    })

    it('drops the menu once the anchor line has scrolled out', () => {
        expect(anchorInView(line(-40), viewport)).toBe(false)
        expect(anchorInView(line(800), viewport)).toBe(false)
    })

    it('honours a margin for sticky chrome', () => {
        expect(anchorInView(line(-10), viewport, 20)).toBe(false)
        expect(anchorInView(line(790), viewport, 20)).toBe(false)
    })
})

describe('sameSelection', () => {
    const anchor = { top: 1, left: 2, right: 3, bottom: 4 }
    it('matches the same text on the same line only', () => {
        const a = { text: 'passage', anchor }
        expect(
            sameSelection(a, { text: 'passage', anchor: { ...anchor } })
        ).toBe(true)
        expect(sameSelection(a, { text: 'other', anchor })).toBe(false)
        expect(
            sameSelection(a, { text: 'passage', anchor: { ...anchor, top: 9 } })
        ).toBe(false)
        expect(sameSelection(null, a)).toBe(false)
    })
})
