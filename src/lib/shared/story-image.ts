import { songWaveform } from './song-waveform'

/**
 * Layout helpers for the `/og/story` share images. The image renderer
 * cannot measure text before it draws, so sizes are picked from a word-wrap
 * estimate: `advance` is a face's average character width in em.
 */

/** Average character widths, in em, of the three faces on the images. */
export const ADVANCE = {
    pixel: 0.56,
    body: 0.6,
    hand: 0.37,
} as const

/**
 * Greedy word-wrap line count for `text` set `width` px wide. Lines may
 * also break after a hyphen, as the renderer breaks them.
 */
export function wrapLines(
    text: string,
    fontSize: number,
    width: number,
    advance: number
): number {
    const perLine = Math.max(1, Math.floor(width / (fontSize * advance)))
    let lines = 1
    let used = 0
    let joined = false
    for (const word of text.split(/\s+/).filter(Boolean)) {
        // "Self-Preservation" can break as "Self-" and "Preservation".
        const parts = word.split(/(?<=-)(?=.)/)
        parts.forEach((part, k) => {
            const gap = used && !(k > 0 && joined) ? 1 : 0
            const need = used + gap + part.length
            if (need > perLine && used) {
                lines += 1
                used = part.length
            } else used = need
            // A part longer than a line breaks across lines.
            while (used > perLine) {
                lines += 1
                used -= perLine
            }
            joined = part.endsWith('-')
        })
    }
    return lines
}

export interface TypeStep {
    size: number
    /** Line height in px. */
    line: number
}

/**
 * The largest step at which `text` fits `maxHeight`, with its line count
 * and height. Falls back to the smallest step when nothing fits.
 */
export function fitText(
    text: string,
    width: number,
    advance: number,
    steps: readonly TypeStep[],
    maxHeight: number
) {
    let pick = steps[steps.length - 1]
    for (const step of steps) {
        if (
            wrapLines(text, step.size, width, advance) * step.line <=
            maxHeight
        ) {
            pick = step
            break
        }
    }
    const lines = wrapLines(text, pick.size, width, advance)
    return { ...pick, lines, height: lines * pick.line }
}

/**
 * A song story's credit is written as `title — singer`; the singer is
 * whatever follows the last dash, so a dash inside a title survives.
 */
export function splitSongCredit(by: string): { title: string; singer: string } {
    const at = by.lastIndexOf(' — ')
    return at < 0
        ? { title: by.trim(), singer: '' }
        : { title: by.slice(0, at).trim(), singer: by.slice(at + 3).trim() }
}

/** Bars across a song story's waveform, and where its playhead stops. */
export const HORIZON_BARS = 60
export const PLAYHEAD_BAR = 26

/**
 * The song's waveform stretched across the story: two of its `/m` waveforms
 * summed, so each bar is a level from 2 to 8 and the song keeps its shape.
 */
export function horizonWaveform(title: string, singer: string): number[] {
    const a = songWaveform(title, singer, HORIZON_BARS)
    const b = songWaveform(singer, title, HORIZON_BARS)
    return a.map((level, i) => level + b[i])
}
