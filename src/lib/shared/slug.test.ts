import { describe, expect, it } from 'vitest'
import { MAX_SLUG_LENGTH, toSlug } from './slug'

describe('toSlug', () => {
    it('turns titles into lowercase dashed segments', () => {
        expect(toSlug('Hello, World!')).toBe('hello-world')
        expect(toSlug('  Self-Preservation   Mechanism ')).toBe(
            'self-preservation-mechanism'
        )
        expect(toSlug('a - b')).toBe('a-b')
    })

    it('keeps the slugs existing tags already have', () => {
        for (const name of ['Bacotan', 'Love', 'Opini'])
            expect(toSlug(name)).toBe(name.toLowerCase())
    })

    it('drops accents instead of letters', () => {
        expect(toSlug('Café Crème')).toBe('cafe-creme')
    })

    it('caps the length without leaving a trailing dash', () => {
        const slug = toSlug(`${'a'.repeat(MAX_SLUG_LENGTH - 1)} b`)
        expect(slug).toBe('a'.repeat(MAX_SLUG_LENGTH - 1))
        expect(toSlug('x'.repeat(100))).toHaveLength(MAX_SLUG_LENGTH)
    })

    it('is empty when the text has no letters or digits', () => {
        expect(toSlug('🌙 — ✨')).toBe('')
    })
})
