/** How many bars a song's waveform has: 14 cells of the 8px graph paper. */
export const WAVEFORM_BARS = 14

/**
 * A song's pixel waveform, drawn from its title and singer: the same song
 * always gets the same bars. Each bar is a level from 1 to 4.
 */
export function songWaveform(
    title: string,
    singer: string,
    bars = WAVEFORM_BARS
): number[] {
    // FNV-1a seed, then a xorshift-multiply step per bar.
    let h = 2166136261
    for (const c of `${title}${singer}`) {
        h ^= c.charCodeAt(0)
        h = Math.imul(h, 16777619)
    }
    h >>>= 0
    const levels: number[] = []
    for (let i = 0; i < bars; i++) {
        h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
        levels.push(1 + (h % 4))
    }
    return levels
}
