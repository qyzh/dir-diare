import { describe, expect, it } from 'vitest'
import { toNoteDate } from './note-date'
import { formatDate } from './utils'

describe('toNoteDate', () => {
    it('keeps ISO timestamps as they are', () => {
        expect(toNoteDate('2026-10-31T12:56:35.584Z')).toBe(
            '2026-10-31T12:56:35.584Z'
        )
    })

    it.each([
        ['04 Juli 2025', '2025-07-04', 'Jul 4, 2025'],
        ['07 november 2025', '2025-11-07', 'Nov 7, 2025'],
        ['12 April 2025', '2025-04-12', 'Apr 12, 2025'],
        ['27 December 2024', '2024-12-27', 'Dec 27, 2024'],
        ['8 April 2025', '2025-04-08', 'Apr 8, 2025'],
        ['17 Agustus 2025', '2025-08-17', 'Aug 17, 2025'],
        ['3 Mei 2025', '2025-05-03', 'May 3, 2025'],
    ])('reads the hand-typed "%s"', (value, iso, shown) => {
        expect(toNoteDate(value)).toBe(iso)
        expect(formatDate(iso)).toBe(shown)
    })

    it.each([undefined, '', 'sometime last year', '40 April 2025'])(
        'gives null for %j',
        (value) => {
            expect(toNoteDate(value)).toBeNull()
        }
    )
})
