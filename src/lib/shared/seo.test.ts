import { describe, expect, it } from 'vitest'
import { SITE_URL } from './constants'
import {
    absoluteUrl,
    buildOgImageUrl,
    buildPageMetadata,
    DEFAULT_DESCRIPTION,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_WIDTH,
    RSS_ALTERNATE_TYPES,
    serializeJsonLd,
    SITE_LOCALE,
    SITE_NAME,
} from './seo'

describe('seo helpers', () => {
    it('resolves relative and absolute URLs against SITE_URL', () => {
        expect(absoluteUrl('/')).toBe(SITE_URL)
        expect(absoluteUrl('/about')).toBe(`${SITE_URL}/about`)
        expect(absoluteUrl('w/hello')).toBe(`${SITE_URL}/w/hello`)
        expect(absoluteUrl('https://example.com/x.png')).toBe(
            'https://example.com/x.png'
        )
    })

    it('builds /og URLs and clamps summaries', () => {
        expect(buildOgImageUrl({ title: SITE_NAME })).toBe(
            `${SITE_URL}/og?title=Dir-diare`
        )
        const withSummary = buildOgImageUrl({
            title: 'Hello World',
            summary: '   Short   summary   ',
        })
        expect(withSummary).toBe(
            `${SITE_URL}/og?title=Hello+World&summary=Short+summary`
        )
    })

    it('escapes < inside serialized JSON-LD to prevent script breakout', () => {
        const json = serializeJsonLd({
            title: '</script><script>alert(1)</script>',
        })
        expect(json).not.toContain('</script>')
        expect(json).toContain('\\u003c/script>')
    })

    it('builds website metadata with canonical, openGraph images, and twitter card', () => {
        const meta = buildPageMetadata({
            absoluteTitle: SITE_NAME,
            description: DEFAULT_DESCRIPTION,
            path: '/',
            ogTitle: SITE_NAME,
        })

        expect(meta.title).toEqual({ absolute: SITE_NAME })
        expect(meta.description).toBe(DEFAULT_DESCRIPTION)
        expect(meta.alternates).toEqual({
            canonical: '/',
            types: RSS_ALTERNATE_TYPES,
        })
        expect(meta.openGraph).toEqual({
            title: SITE_NAME,
            description: DEFAULT_DESCRIPTION,
            url: SITE_URL,
            siteName: SITE_NAME,
            locale: SITE_LOCALE,
            type: 'website',
            images: [
                {
                    url: `${SITE_URL}/og?title=Dir-diare`,
                    width: OG_IMAGE_WIDTH,
                    height: OG_IMAGE_HEIGHT,
                    alt: SITE_NAME,
                },
            ],
        })
        expect(meta.twitter).toEqual({
            card: 'summary_large_image',
            title: SITE_NAME,
            description: DEFAULT_DESCRIPTION,
            images: [`${SITE_URL}/og?title=Dir-diare`],
        })
    })

    it('builds article metadata with timestamps, authors, and tags', () => {
        const meta = buildPageMetadata({
            title: 'First Post',
            description: 'Summary here',
            path: '/w/first-post',
            type: 'article',
            ogSummary: 'Summary here',
            publishedTime: '2026-01-01T00:00:00Z',
            modifiedTime: '2026-01-02T00:00:00Z',
            authors: ['qyzh'],
            tags: ['notes'],
        })

        expect(meta.title).toBe('First Post')
        expect(meta.alternates).toEqual({
            canonical: '/w/first-post',
            types: RSS_ALTERNATE_TYPES,
        })
        expect(meta.openGraph).toMatchObject({
            title: 'First Post',
            type: 'article',
            url: `${SITE_URL}/w/first-post`,
            publishedTime: '2026-01-01T00:00:00Z',
            modifiedTime: '2026-01-02T00:00:00Z',
            authors: ['qyzh'],
            tags: ['notes'],
            images: [
                {
                    url: `${SITE_URL}/og?title=First+Post&summary=Summary+here`,
                    width: OG_IMAGE_WIDTH,
                    height: OG_IMAGE_HEIGHT,
                    alt: 'First Post',
                },
            ],
        })
    })
})
