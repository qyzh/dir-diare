import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AUTHORIZED_USER, SITE_URL } from '@/lib/shared/constants'
import PostJsonLd from './post-json-ld'
import {
    AboutJsonLd,
    BreadcrumbJsonLd,
    PERSON_ID,
    WebsiteJsonLd,
} from './json-ld'

function parseScriptJson(html: string) {
    const match = html.match(
        /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/
    )
    if (!match) throw new Error('Expected JSON-LD script tag')
    return JSON.parse(match[1])
}

describe('PostJsonLd', () => {
    it('renders BlogPosting schema with wordCount, keywords, author URL, and escaped </script>', () => {
        const html = renderToStaticMarkup(
            <PostJsonLd
                type="writing"
                post={{
                    title: 'Notes on </script> escaping',
                    slug: 'notes-escaping',
                    publishedAt: '2026-03-01T00:00:00.000Z',
                    updatedAt: '2026-03-05T00:00:00.000Z',
                    summary: 'Short summary',
                    tags: ['notes', 'web'],
                    content: 'one two three four',
                }}
            />
        )

        expect(html).not.toContain('</script> escaping')
        expect(html).toContain('\\u003c/script>')

        const data = parseScriptJson(html)
        expect(data).toMatchObject({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: 'Notes on </script> escaping',
            datePublished: '2026-03-01T00:00:00.000Z',
            dateModified: '2026-03-05T00:00:00.000Z',
            description: 'Short summary',
            url: `${SITE_URL}/w/notes-escaping`,
            image: `${SITE_URL}/og?title=Notes+on+%3C%2Fscript%3E+escaping&summary=Short+summary`,
            author: {
                '@type': 'Person',
                '@id': PERSON_ID,
                name: AUTHORIZED_USER,
                url: `${SITE_URL}/about`,
            },
            keywords: ['notes', 'web'],
            wordCount: 4,
            inLanguage: 'en',
        })
    })

    it('renders SoftwareSourceCode when repoUrl is present and CreativeWork otherwise', () => {
        const withRepo = parseScriptJson(
            renderToStaticMarkup(
                <PostJsonLd
                    type="art"
                    post={{
                        title: 'Open Tool',
                        slug: 'open-tool',
                        publishedAt: '2026-02-01T00:00:00.000Z',
                        summary: 'CLI tool',
                        image: '/api/images/507f1f77bcf86cd799439011',
                        repoUrl: 'https://github.com/example/open-tool',
                        liveUrl: 'https://example.com/open-tool',
                    }}
                />
            )
        )
        expect(withRepo).toMatchObject({
            '@type': 'SoftwareSourceCode',
            name: 'Open Tool',
            url: `${SITE_URL}/l/open-tool`,
            codeRepository: 'https://github.com/example/open-tool',
            sameAs: 'https://example.com/open-tool',
            image: [
                `${SITE_URL}/api/images/507f1f77bcf86cd799439011`,
                `${SITE_URL}/og?title=Open+Tool&summary=CLI+tool`,
            ],
        })

        const withoutRepo = parseScriptJson(
            renderToStaticMarkup(
                <PostJsonLd
                    type="art"
                    post={{
                        title: 'Sketch',
                        slug: 'sketch',
                        publishedAt: '2026-02-01T00:00:00.000Z',
                    }}
                />
            )
        )
        expect(withoutRepo['@type']).toBe('CreativeWork')
        expect(withoutRepo.image).toBe(`${SITE_URL}/og?title=Sketch`)
    })
})

describe('site and breadcrumb JSON-LD', () => {
    it('renders BreadcrumbList with absolute item URLs and skips empty lists', () => {
        expect(renderToStaticMarkup(<BreadcrumbJsonLd items={[]} />)).toBe('')

        const data = parseScriptJson(
            renderToStaticMarkup(
                <BreadcrumbJsonLd
                    items={[
                        { name: 'Home', path: '/' },
                        { name: 'Journal', path: '/w' },
                    ]}
                />
            )
        )
        expect(data).toEqual({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Home',
                    item: SITE_URL,
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Journal',
                    item: `${SITE_URL}/w`,
                },
            ],
        })
    })

    it('renders WebsiteJsonLd and AboutJsonLd with shared person @id', () => {
        const site = parseScriptJson(renderToStaticMarkup(<WebsiteJsonLd />))
        expect(site['@graph']).toHaveLength(2)
        expect(site['@graph'][0]).toMatchObject({
            '@type': 'WebSite',
            url: SITE_URL,
            author: { '@id': PERSON_ID },
        })
        expect(site['@graph'][1]).toMatchObject({
            '@type': 'Person',
            '@id': PERSON_ID,
            url: `${SITE_URL}/about`,
        })

        const about = parseScriptJson(
            renderToStaticMarkup(<AboutJsonLd description="Bio here" />)
        )
        expect(about).toMatchObject({
            '@type': 'ProfilePage',
            url: `${SITE_URL}/about`,
            mainEntity: {
                '@type': 'Person',
                '@id': PERSON_ID,
                description: 'Bio here',
            },
        })
    })
})
