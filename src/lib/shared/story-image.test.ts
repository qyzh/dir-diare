import { describe, expect, it } from 'vitest'
import {
    fitText,
    HORIZON_BARS,
    horizonWaveform,
    splitSongCredit,
    wrapLines,
} from './story-image'

describe('wrapLines', () => {
    it('wraps on word boundaries', () => {
        // 10 characters per line at 10px with a 0.5em advance over 50px.
        expect(wrapLines('aaaa bbbb', 10, 50, 0.5)).toBe(1)
        expect(wrapLines('aaaa bbbb cccc', 10, 50, 0.5)).toBe(2)
        expect(wrapLines('', 10, 50, 0.5)).toBe(1)
    })

    it('breaks after a hyphen the way the renderer does', () => {
        // 15 characters per line: "Self-" / "Preservation" / "Mechanism".
        expect(wrapLines('Self-Preservation Mechanism', 10, 75, 0.5)).toBe(3)
        expect(wrapLines('well-kept', 10, 75, 0.5)).toBe(1)
    })

    it('breaks a word longer than a line', () => {
        expect(wrapLines('a'.repeat(25), 10, 50, 0.5)).toBe(3)
    })
})

describe('fitText', () => {
    const steps = [
        { size: 40, line: 40 },
        { size: 20, line: 20 },
    ]

    it('keeps the largest size that fits', () => {
        const fit = fitText('short text', 400, 0.5, steps, 100)
        expect(fit).toMatchObject({ size: 40, lines: 1, height: 40 })
    })

    it('steps down for longer text and falls back to the smallest', () => {
        const long = 'word '.repeat(40)
        expect(fitText(long, 400, 0.5, steps, 200).size).toBe(20)
        expect(fitText(long.repeat(10), 400, 0.5, steps, 200).size).toBe(20)
    })
})

describe('splitSongCredit', () => {
    it('splits on the last dash', () => {
        expect(splitSongCredit('Tak Lagi Sama — Noah')).toEqual({
            title: 'Tak Lagi Sama',
            singer: 'Noah',
        })
        expect(splitSongCredit('A — B — Singer')).toEqual({
            title: 'A — B',
            singer: 'Singer',
        })
        expect(splitSongCredit('Only Title')).toEqual({
            title: 'Only Title',
            singer: '',
        })
    })
})

describe('horizonWaveform', () => {
    it('is the same for the same song, with levels from 2 to 8', () => {
        const wave = horizonWaveform('Tak Lagi Sama', 'Noah')
        expect(wave).toHaveLength(HORIZON_BARS)
        expect(wave).toEqual(horizonWaveform('Tak Lagi Sama', 'Noah'))
        expect(Math.min(...wave)).toBeGreaterThanOrEqual(2)
        expect(Math.max(...wave)).toBeLessThanOrEqual(8)
        expect(wave).not.toEqual(horizonWaveform('Baby', 'Justin Bieber'))
    })
})
