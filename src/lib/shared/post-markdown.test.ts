import { describe, expect, it } from 'vitest'
import type { Post } from '../server/content/posts'
import {
    postMarkdownFilename,
    postToMarkdown,
    type PostMarkdownSource,
} from './post-markdown'

const full: PostMarkdownSource = {
    title: 'Hello world',
    slug: 'hello-world',
    status: 'published',
    content: 'First line.\n\nSecond line.\n',
    summary: 'A short summary',
    tags: ['a', 'b'],
    publishedAt: '2026-01-02T03:04:05.000Z',
    updatedAt: '2026-02-03T04:05:06.000Z',
    author: 'Ada',
    citation: [
        {
            author: 'Doe, J.',
            title: 'A Book',
            url: 'https://example.com',
            publisher: 'Press',
            year: '2020',
            note: 'p. 4',
        },
    ],
}

describe('postToMarkdown', () => {
    it('writes a full post as frontmatter plus the body', () => {
        expect(postToMarkdown(full)).toBe(
            [
                '---',
                'title: "Hello world"',
                'slug: "hello-world"',
                'status: "published"',
                'publishedAt: "2026-01-02T03:04:05.000Z"',
                'updatedAt: "2026-02-03T04:05:06.000Z"',
                'author: "Ada"',
                'tags: ["a", "b"]',
                'summary: "A short summary"',
                'citation:',
                '  - author: "Doe, J."',
                '    title: "A Book"',
                '    url: "https://example.com"',
                '    publisher: "Press"',
                '    year: "2020"',
                '    note: "p. 4"',
                '---',
                '',
                'First line.',
                '',
                'Second line.',
                '',
            ].join('\n')
        )
    })

    it('keeps the key order whatever the input order', () => {
        const shuffled: PostMarkdownSource = {
            citation: { title: 'T' },
            summary: 's',
            tags: ['x'],
            author: 'A',
            updatedAt: 'u',
            publishedAt: 'p',
            content: 'c',
            status: 'draft',
            slug: 'sl',
            title: 'ti',
        }
        const keys = postToMarkdown(shuffled)
            .split('\n')
            .filter((line) => /^[a-zA-Z]+:/.test(line))
            .map((line) => line.split(':')[0])
        expect(keys).toEqual([
            'title',
            'slug',
            'status',
            'publishedAt',
            'updatedAt',
            'author',
            'tags',
            'summary',
            'citation',
        ])
    })

    it('omits missing and empty fields', () => {
        const out = postToMarkdown({
            title: 'T',
            slug: 's',
            status: 'draft',
            content: 'body',
            summary: '   ',
            tags: [],
            publishedAt: '',
            author: undefined,
            citation: null,
        })
        expect(out).toBe(
            '---\ntitle: "T"\nslug: "s"\nstatus: "draft"\n---\n\nbody\n'
        )
    })

    it('omits citations that only hold empty entries', () => {
        const out = postToMarkdown({
            ...full,
            citation: [{}, { title: '  ' }],
        })
        expect(out).not.toContain('citation')
    })

    it('JSON-quotes colons, hashes, quotes, newlines and non-ASCII', () => {
        const out = postToMarkdown({
            title: 'Note: "quoted" # not a comment',
            slug: 's',
            status: 'draft',
            content: 'x',
            summary: 'line one\nline two — café ✓',
            tags: ['a: b', '#c'],
        })
        expect(out).toContain('title: "Note: \\"quoted\\" # not a comment"')
        expect(out).toContain('summary: "line one\\nline two — café ✓"')
        expect(out).toContain('tags: ["a: b", "#c"]')
        expect(out.split('\n').slice(0, 7)).toHaveLength(7)
    })

    it('writes one citation object as a one-item list', () => {
        const out = postToMarkdown({
            ...full,
            citation: { author: 'Solo', year: '1999' },
        })
        expect(out).toContain(
            'citation:\n  - author: "Solo"\n    year: "1999"\n'
        )
    })

    it('filters empty entries out of a citation array and skips empty keys', () => {
        const out = postToMarkdown({
            ...full,
            citation: [
                { title: 'One', author: '' },
                {},
                { url: 'https://b.example', note: 'n' },
            ],
        })
        expect(out).toContain(
            [
                'citation:',
                '  - title: "One"',
                '  - url: "https://b.example"',
                '    note: "n"',
                '---',
            ].join('\n')
        )
    })

    it('never writes _id, kudos or other fields of a real Post', () => {
        const post: Post & { extra: string } = {
            _id: '507f1f77bcf86cd799439011',
            slug: 'real',
            title: 'Real',
            content: 'text',
            publishedAt: '2026-01-01T00:00:00.000Z',
            author: 'Me',
            status: 'published',
            kudos: 42,
            extra: 'secret',
        }
        const out = postToMarkdown(post)
        expect(out).not.toContain('_id')
        expect(out).not.toContain('507f1f77')
        expect(out).not.toContain('kudos')
        expect(out).not.toContain('42')
        expect(out).not.toContain('secret')
        expect(out).toContain('author: "Me"')
    })

    it('keeps the body byte for byte', () => {
        const content =
            '\n\n  indented\n---\ntitle: fake\n---\ntrailing   \n\n\n'
        const out = postToMarkdown({ ...full, content })
        expect(out.endsWith(`---\n\n${content}`)).toBe(true)
    })

    it('adds one final newline only when the body lacks one', () => {
        expect(postToMarkdown({ ...full, content: 'no newline' })).toMatch(
            /---\n\nno newline\n$/
        )
        expect(postToMarkdown({ ...full, content: 'has\n' })).toMatch(
            /---\n\nhas\n$/
        )
    })
})

describe('postMarkdownFilename', () => {
    it('uses the slug', () => {
        expect(postMarkdownFilename({ slug: 'my-post', title: 'Other' })).toBe(
            'my-post.md'
        )
    })

    it('falls back to the slug made from the title', () => {
        expect(postMarkdownFilename({ slug: '', title: 'Café Notes!' })).toBe(
            'cafe-notes.md'
        )
    })

    it('falls back to post when nothing makes a slug', () => {
        expect(postMarkdownFilename({ slug: '  ', title: '???' })).toBe(
            'post.md'
        )
        expect(postMarkdownFilename({ slug: '', title: '' })).toBe('post.md')
    })
})
