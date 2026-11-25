import { describe, expect, it } from 'vitest'
import {
    checkHeadings,
    checkImagesHaveAlt,
    checkPublicHtml,
    checkRobotsTxt,
    checkRssXml,
    parseSitemapPaths,
} from '../scripts/seo-check.mjs'

const SITE = 'https://dir.thisnot.my.id'

function validHtml(overrides?: {
    path?: string
    title?: string
    robots?: string
    body?: string
    jsonLd?: string
    omitOgImage?: boolean
    omitCanonical?: boolean
    omitRss?: boolean
}) {
    const path = overrides?.path ?? '/about'
    const canonical = `${SITE}${path === '/' ? '' : path}`
    const title = overrides?.title ?? 'About | Dir-diare'
    const robots = overrides?.robots
        ? `<meta name="robots" content="${overrides.robots}" />`
        : ''
    const ogImage = overrides?.omitOgImage
        ? ''
        : `<meta property="og:image" content="${SITE}/og?title=About" />`
    const canonicalTag = overrides?.omitCanonical
        ? ''
        : `<link rel="canonical" href="${canonical}" />`
    const rssTag = overrides?.omitRss
        ? ''
        : `<link rel="alternate" type="application/rss+xml" href="/rss.xml" />`
    const jsonLd =
        overrides?.jsonLd ??
        `<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage"}</script>`
    const body =
        overrides?.body ??
        `<h1>About</h1><h2>Section</h2><img src="/images/a.png" alt="Sprite" />`

    return `<!doctype html>
<html lang="en">
<head>
  <title>${title}</title>
  <meta name="description" content="Personal journal by qyzh with notes, writing, and experiments." />
  ${robots}
  ${canonicalTag}
  ${rssTag}
  <meta property="og:title" content="About" />
  <meta property="og:description" content="Personal journal by qyzh with notes, writing, and experiments." />
  <meta property="og:url" content="${canonical}" />
  ${ogImage}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${SITE}/og?title=About" />
</head>
<body>
  <main>${jsonLd}${body}</main>
</body>
</html>`
}

describe('seo-check helpers', () => {
    it('passes on well-formed SSR HTML', () => {
        const result = checkPublicHtml('/about', validHtml(), SITE)
        expect(result.errors).toEqual([])
        expect(result.warnings).toEqual([])
        expect(result.title).toBe('About | Dir-diare')
    })

    it('detects missing og:image, canonical, RSS alternate, and accidental noindex', () => {
        const html = validHtml({
            omitOgImage: true,
            omitCanonical: true,
            omitRss: true,
            robots: 'noindex, nofollow',
        })
        const result = checkPublicHtml('/about', html, SITE)
        expect(result.errors).toEqual(
            expect.arrayContaining([
                'Missing <link rel="canonical">',
                'Missing <link rel="alternate" type="application/rss+xml">',
                'Missing meta tag: og:image',
                'Public page unexpectedly contains noindex (noindex, nofollow)',
            ])
        )
    })

    it('detects duplicate h1, skipped heading levels, missing alt, invalid JSON-LD, and span role="link" on /w', () => {
        const html = validHtml({
            path: '/w',
            body: `<h1>Journal</h1><h1>Extra</h1><h3>Skipped</h3><img src="/a.png" /><span role="link">tag</span>`,
            jsonLd: `<script type="application/ld+json">{bad json</script>`,
        })
        const result = checkPublicHtml('/w', html, SITE)
        expect(result.errors).toEqual(
            expect.arrayContaining([
                'Expected 1 <h1>, found 2',
                'Skipped heading level(s): h1 -> h3',
                'Found 1 <img> element(s) missing alt attribute',
                'Found non-crawlable <span role="link"> on /w',
            ])
        )
        expect(result.errors.some((e) => e.startsWith('Invalid JSON-LD'))).toBe(
            true
        )
    })

    it('ignores headings and images inside script/template blocks', () => {
        const sample = `<script>const x = "<h1>Fake</h1><img>";</script><main><h1>Real</h1><h2>Sub</h2><img alt="" src="/a.png" /></main>`
        expect(checkHeadings(sample)).toEqual({ h1Count: 1, skipped: [] })
        expect(checkImagesHaveAlt(sample)).toBe(0)
    })

    it('validates sitemap paths and catches duplicates and leaked private routes', () => {
        const ok = parseSitemapPaths(
            `<urlset><url><loc>${SITE}</loc></url><url><loc>${SITE}/w/a</loc></url></urlset>`,
            SITE
        )
        expect(ok.errors).toEqual([])
        expect(ok.paths).toEqual(['/', '/w/a'])

        const bad = parseSitemapPaths(
            `<urlset><url><loc>${SITE}/w/a</loc></url><url><loc>${SITE}/w/a</loc></url><url><loc>${SITE}/x/posts</loc></url></urlset>`,
            SITE
        )
        expect(bad.errors).toEqual([
            `Sitemap contains duplicate URL: ${SITE}/w/a`,
            'Sitemap leaks admin route: /x/posts',
        ])
    })

    it('validates robots.txt and rss.xml', () => {
        expect(
            checkRobotsTxt(
                `User-Agent: *\nAllow: /api/images/\nDisallow: /x/\nSitemap: ${SITE}/sitemap.xml\n`,
                SITE
            )
        ).toEqual([])
        expect(checkRobotsTxt('User-Agent: *\n', SITE)).toHaveLength(3)

        expect(
            checkRssXml(
                `<rss version="2.0"><channel><atom:link href="${SITE}/rss.xml" rel="self" /></channel></rss>`,
                SITE
            )
        ).toEqual([])
        expect(checkRssXml('<xml />', SITE)).toHaveLength(2)
    })
})
