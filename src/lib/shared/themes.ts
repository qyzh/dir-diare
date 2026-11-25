/**
 * The site's colour themes. Each one is a palette, nothing else: the same
 * layout and type in different colours. The palette values live in
 * global.css (`@theme` for the default, `:root[data-theme='…']` for the
 * rest); this list names them for the picker and for @wrksz/themes.
 */
export type Theme = {
    id: string
    /** Short description shown next to the name in the picker. */
    note: string
    scheme: 'dark' | 'light'
    /** Page background and accent, for the picker's swatch. */
    swatch: { bg: string; accent: string }
}

export const THEMES = [
    {
        id: 'dirOridiare',
        note: 'warm charcoal, old gold',
        scheme: 'dark',
        swatch: { bg: '#151515', accent: '#c4aa7e' },
    },
    {
        id: 'dirAsh',
        note: 'pure greys, white accent',
        scheme: 'dark',
        swatch: { bg: '#151515', accent: '#e8e8e8' },
    },
    {
        id: 'dirBurgundir',
        note: 'violet-black, wine red',
        scheme: 'dark',
        swatch: { bg: '#19171b', accent: '#e25160' },
    },
    {
        id: 'dirPaper',
        note: 'cream paper, sepia ink',
        scheme: 'light',
        swatch: { bg: '#f5efe6', accent: '#8a5f28' },
    },
] as const satisfies readonly Theme[]

export type ThemeId = (typeof THEMES)[number]['id']

export const DEFAULT_THEME: ThemeId = 'dirOridiare'

export const THEME_IDS: ThemeId[] = THEMES.map((theme) => theme.id)

/** localStorage key; kept from the earlier dark-only setup. */
export const THEME_STORAGE_KEY = 'dir-diare-theme'

export function isThemeId(value: unknown): value is ThemeId {
    return THEME_IDS.includes(value as ThemeId)
}
