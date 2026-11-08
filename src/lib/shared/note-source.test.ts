import { describe, expect, it } from 'vitest'
import { describeNoteSource, formatClock } from './note-source'

describe('formatClock', () => {
    it.each([
        [0, '0:00'],
        [919, '15:19'],
        [1829, '30:29'],
        [5588, '1:33:08'],
    ])('%i seconds reads %s', (seconds, clock) => {
        expect(formatClock(seconds)).toBe(clock)
    })
})

describe('describeNoteSource', () => {
    it.each([
        [
            'https://youtu.be/t-lQwlxNKgk?si=SnGz2Iqp68_T3k58&t=919',
            'watch from 15:19',
        ],
        [
            'https://www.youtube.com/live/_9s-pd4de2I?si=COkN4nekAMeK39l1&t=5588',
            'watch from 1:33:08',
        ],
        ['https://www.youtube.com/watch?v=abc&t=1h2m3s', 'watch from 1:02:03'],
        ['https://youtu.be/abc?t=90s', 'watch from 1:30'],
        ['https://youtu.be/abc', 'watch on YouTube'],
        ['https://www.threads.com/share/BAL9D-2DY4/', 'read on Threads'],
        ['https://www.threads.net/@someone/post/1', 'read on Threads'],
        [
            'https://www.brainyquote.com/quotes/martin_luther_king_jr_103571',
            'brainyquote.com',
        ],
        ['https://alkitab.mobi/tb/Ams/6/9/', 'alkitab.mobi'],
    ])('names %s as "%s" and keeps the link', (source, label) => {
        expect(describeNoteSource(source)).toEqual({
            kind: 'link',
            href: source,
            label,
        })
    })

    it('leaves a plain-text source as text', () => {
        expect(describeNoteSource('Atomic Habits, ch. 2')).toEqual({
            kind: 'text',
            label: 'Atomic Habits, ch. 2',
        })
    })

    it('has nothing to show for an empty source', () => {
        expect(describeNoteSource(undefined)).toBeNull()
        expect(describeNoteSource('   ')).toBeNull()
    })
})
