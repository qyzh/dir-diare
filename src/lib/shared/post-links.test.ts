import { describe, expect, it } from 'vitest'
import { linksToPost, relinkPost } from './post-links'
import { ContentValidationError, normalizedSlug } from './content-validation'

describe('normalizedSlug', () => {
    it('applies the same rule as addresses made from a title', () => {
        expect(normalizedSlug('  Hello, World! ')).toBe('hello-world')
        expect(normalizedSlug('Café au lait')).toBe('cafe-au-lait')
        expect(normalizedSlug('a/b?c#d%e')).toBe('a-b-c-d-e')
        expect(normalizedSlug('x'.repeat(80))).toHaveLength(64)
    })

    it('rejects empty text, text with no letters or digits, and non-text', () => {
        for (const value of ['', '   ', '---', '🌙 ✨', '../', null, 3])
            expect(() => normalizedSlug(value)).toThrow(ContentValidationError)
    })
})

describe('relinkPost', () => {
    const text = [
        'See [the old one](/w/old) and [a heading](/w/old#part).',
        'Full: https://dir.thisnot.my.id/w/old?ref=1 and <a href="/w/old/">x</a>',
        'Not these: /w/old-two, /w/older, /w/old/more, /x/w/old,',
        'https://example.com/w/old.',
    ].join('\n')

    it('rewrites links to the moved Post and nothing else', () => {
        expect(relinkPost(text, 'old', 'new')).toBe(
            [
                'See [the old one](/w/new) and [a heading](/w/new#part).',
                'Full: https://dir.thisnot.my.id/w/new?ref=1 and <a href="/w/new/">x</a>',
                'Not these: /w/old-two, /w/older, /w/old/more, /x/w/old,',
                'https://example.com/w/old.',
            ].join('\n')
        )
    })

    it('tells whether text links to a Post at all', () => {
        expect(linksToPost(text, 'old')).toBe(true)
        expect(linksToPost('/w/older and /w/old-two', 'old')).toBe(false)
        expect(linksToPost('/w/a.b', 'a.b')).toBe(true)
        expect(linksToPost('/w/axb', 'a.b')).toBe(false)
    })
})
