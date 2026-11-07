import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { DEFAULT_THEME, isThemeId, THEME_IDS, THEMES } from './themes'

const css = readFileSync(
    path.resolve(__dirname, '../../app/global.css'),
    'utf8'
)

function declarations(body: string): Map<string, string> {
    const out = new Map<string, string>()
    for (const m of body.matchAll(/(--color-[\w-]+):\s*([^;]+);/g))
        out.set(m[1], m[2].trim())
    return out
}

const defaults = declarations(css.match(/@theme \{([\s\S]*?)\n\}/)![1])

function themeBlock(id: string): Map<string, string> | undefined {
    const m = css.match(
        new RegExp(`\\n\\[data-theme='${id}'\\] \\{([\\s\\S]*?)\\n\\}`)
    )
    return m ? declarations(m[1]) : undefined
}

// The palette every theme must set: backgrounds, lines, the text ladder and
// the accent ramp. Feedback colours (danger, success, warning) may be shared
// by dark themes, so only light themes must override them.
const PALETTE = [...defaults.keys()].filter((name) =>
    /^--color-(bg|line|text|code|accent)/.test(name)
)

describe('themes', () => {
    it('has the default first and unique ids', () => {
        expect(THEMES[0].id).toBe(DEFAULT_THEME)
        expect(new Set(THEME_IDS).size).toBe(THEME_IDS.length)
    })

    it('finds the palette in the @theme block', () => {
        expect(PALETTE).toEqual(
            expect.arrayContaining([
                '--color-bg',
                '--color-line',
                '--color-text-main',
                '--color-accent',
            ])
        )
    })

    it('repeats the @theme palette in the default block', () => {
        // The block lets a preview card show dirOridiare inside another theme.
        const block = themeBlock(DEFAULT_THEME)
        const differs = PALETTE.filter(
            (name) => block?.get(name) !== defaults.get(name)
        )
        expect(differs).toEqual([])
    })

    for (const theme of THEMES) {
        describe(theme.id, () => {
            const block = themeBlock(theme.id)

            it('has a block in global.css', () => {
                expect(block).toBeDefined()
            })

            it('sets every palette token', () => {
                const missing = PALETTE.filter((name) => !block?.has(name))
                expect(missing).toEqual([])
            })

            it('sets every colour token when it is a light theme', () => {
                if (theme.scheme !== 'light') return
                const missing = [...defaults.keys()].filter(
                    (name) => !block?.has(name)
                )
                expect(missing).toEqual([])
            })

            it('matches its swatch', () => {
                expect(block?.get('--color-bg')).toBe(theme.swatch.bg)
                expect(block?.get('--color-accent')).toBe(theme.swatch.accent)
            })
        })
    }

    it('has no CSS block for a theme that is not listed', () => {
        const ids = [...css.matchAll(/\[data-theme='([^']+)'\]/g)].map(
            (m) => m[1]
        )
        expect(ids.filter((id) => !isThemeId(id))).toEqual([])
    })

    it('rejects unknown ids, including the old "dark" value', () => {
        expect(isThemeId('dirAsh')).toBe(true)
        expect(isThemeId('dark')).toBe(false)
        expect(isThemeId(undefined)).toBe(false)
    })
})
