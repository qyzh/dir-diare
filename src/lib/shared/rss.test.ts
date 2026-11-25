import { describe, expect, it } from 'vitest'
import { SITE_URL } from './constants'
import { buildRssXml, escapeXml } from './rss'

describe('rss builder', () => {
    it('escapes XML entities', () => {
        expect(escapeXml(`a & b < c > d "e" 'f'`)).toBe(
            'a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;'
        )
    })

    it('sorts newest-first and emits valid RSS 2.0 XML with categories and self link', () => {
        const xml = buildRssXml([
            {
                title: 'Older & Wiser',
                path: '/w/older',
                publishedAt: '2026-01-01T00:00:00.000Z',
                summary: 'First <summary>',
                tags: ['notes', 'notes'],
                section: 'Journal',
            },
            {
                title: "Newer 'Project'",
                path: '/l/newer',
                publishedAt: '2026-03-10T12:00:00.000Z',
                tags: ['code'],
                section: 'Projects',
            },
        ])

        expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
        expect(xml).toContain(
            `<atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />`
        )
        expect(xml).toContain(
            '<lastBuildDate>Tue, 10 Mar 2026 12:00:00 GMT</lastBuildDate>'
        )
        expect(xml).toContain('<title>Older &amp; Wiser</title>')
        expect(xml).toContain(
            '<description>First &lt;summary&gt;</description>'
        )
        expect(xml).toContain(
            `<guid isPermaLink="true">${SITE_URL}/l/newer</guid>`
        )
        expect(xml).toContain('<category>Projects</category>')
        expect(xml).toContain('<category>code</category>')

        const newerPos = xml.indexOf(`${SITE_URL}/l/newer`)
        const olderPos = xml.indexOf(`${SITE_URL}/w/older`)
        expect(newerPos).toBeLessThan(olderPos)
    })

    it('omits lastBuildDate when there are no items', () => {
        const xml = buildRssXml([])
        expect(xml).not.toContain('<lastBuildDate>')
        expect(xml).toContain('<channel>')
    })
})
