/**
 * The launchpad rocket, one character per graph-paper cell. Drawn by the
 * share images (`app/og`); the footer drew it too until the survey map.
 */
export const ROCKET = [
    '....A....',
    '...AAD...',
    '..AAADD..',
    '..BBBBS..',
    '..BBBBS..',
    '..BwwwS..',
    '..BwHwS..',
    '..BwwwS..',
    '..BBBBS..',
    '..AAAAD..',
    '..BBBBS..',
    '..BBBBS..',
    '.ABBBBSD.',
    'AABBBBSDD',
    'AABBBBSDD',
    'AA.NNN.DD',
    '...NNN...',
]
export const ROCKET_W = ROCKET[0].length
export const ROCKET_H = ROCKET.length
/** Sprite column of the nozzle's center. */
export const NOZZLE = 4

/** The palette role each sprite character is painted in. */
export const ROCKET_PAINT = {
    A: 'gold',
    D: 'dim',
    B: 'bright',
    S: 'mid',
    w: 'dim',
    H: 'hot',
    N: 'faint',
} as const

/** One flame cell, `k` rows below the nozzle; `side` is -1, 0 or 1. */
export function flameRole(k: number, length: number, side: number) {
    if (side !== 0) return k < 2 ? 'gold' : 'dim'
    return k < 2 ? 'hot' : k < 4 ? 'gold' : k < length - 1 ? 'dim' : 'deep'
}
