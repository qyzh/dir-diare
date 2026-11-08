import { describe, expect, it } from 'vitest'
import { WAVEFORM_BARS, songWaveform } from './song-waveform'

describe('songWaveform', () => {
    it('gives the same song the same bars every time', () => {
        expect(songWaveform('Baby', 'Justin Bieber')).toEqual(
            songWaveform('Baby', 'Justin Bieber')
        )
    })

    it('gives different songs different bars', () => {
        expect(songWaveform('Baby', 'Justin Bieber')).not.toEqual(
            songWaveform('If I Knew', 'Bruno Mars')
        )
    })

    it('draws one level from 1 to 4 per bar', () => {
        const bars = songWaveform('Tak Lagi Sama', 'Noah')
        expect(bars).toHaveLength(WAVEFORM_BARS)
        for (const level of bars) {
            expect(Number.isInteger(level)).toBe(true)
            expect(level).toBeGreaterThanOrEqual(1)
            expect(level).toBeLessThanOrEqual(4)
        }
    })

    it('draws a waveform even with empty text', () => {
        expect(songWaveform('', '', 3)).toHaveLength(3)
    })
})
