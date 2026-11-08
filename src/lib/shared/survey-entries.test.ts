import { describe, expect, it } from 'vitest'
import { pinNote, toSurvey } from './survey-entries'

const post = (slug: string, publishedAt: string, content = 'a b c') => ({
    slug,
    title: slug.toUpperCase(),
    content,
    publishedAt,
})

describe('toSurvey', () => {
    it('pins entries oldest first, whatever order they come in', () => {
        const survey = toSurvey([
            post('b', '2025-06-10'),
            post('c', '2026-06-03', 'one two'),
            post('a', '2024-05-10'),
        ])
        expect(survey.entries.map((e) => e.slug)).toEqual(['a', 'b', 'c'])
        expect(survey.entries[2]).toEqual({
            slug: 'c',
            title: 'C',
            date: 'Jun 3, 2026',
            words: 2,
        })
        expect(survey.total).toBe(3)
        expect(survey.lastSurveyed).toBe('Jun 3, 2026')
    })

    it('keeps only the newest entries past the limit', () => {
        const posts = Array.from({ length: 5 }, (_, i) =>
            post(`p${i}`, `2025-01-0${i + 1}`)
        )
        const survey = toSurvey(posts, 3)
        expect(survey.entries.map((e) => e.slug)).toEqual(['p2', 'p3', 'p4'])
        expect(survey.total).toBe(5)
    })

    it('has nothing to pin before the first entry', () => {
        expect(toSurvey([])).toEqual({
            entries: [],
            total: 0,
            lastSurveyed: null,
        })
    })
})

describe('pinNote', () => {
    it('says how the entries are pinned', () => {
        expect(pinNote(toSurvey([]))).toBe('no entries yet, no pins')
        expect(pinNote(toSurvey([post('a', '2024-05-10')]))).toBe(
            '1 entry, one pin'
        )
        expect(
            pinNote(
                toSurvey([post('a', '2024-05-10'), post('b', '2025-01-01')])
            )
        ).toBe('2 entries, one pin each')
        const many = Array.from({ length: 4 }, (_, i) =>
            post(`p${i}`, `2025-01-0${i + 1}`)
        )
        expect(pinNote(toSurvey(many, 2))).toBe(
            'the newest 2 of 4 entries pinned'
        )
    })
})
