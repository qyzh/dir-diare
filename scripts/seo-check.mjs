import { pathToFileURL } from 'node:url'

const DEFAULT_BASE_URL = 'http://127.0.0.1:3000'
const DEFAULT_SITE_URL = 'https://dir.thisnot.my.id'
const STATIC_PUBLIC_PATHS = [
    '/',
    '/about',
    '/w',
    '/w/tags',
    '/l',
    '/n',
    '/m',
    '/g',
]

/**
 * @param {string} value
 * @returns {string}
 */
function decodeEntities(value) {
    return value
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&#x27;/gi, "'")
}

/**
 * @param {string} tag
 * @returns {Record<string, string>}
 */
function parseTagAttrs(tag) {
    /** @type {Record<string, string>} */
    const attrs = {}
    const re =
        /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
    let match
    while ((match = re.exec(tag)) !== null) {
        const key = match[1].toLowerCase()
        if (key === 'meta' || key === 'link' || key === 'img' || key === 'html')
            continue
        const val = match[2] ?? match[3] ?? match[4] ?? ''
        attrs[key] = decodeEntities(val)
    }
    return attrs
}

/**
 * Removes script, style, and template blocks before scanning rendered HTML.
 * @param {string} html
 * @returns {string}
 */
export function stripNonContentBlocks(html) {
    return html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '')
}

/**
 * Extracts head metadata, links, html lang, and JSON-LD payloads from HTML.
 * @param {string} html
 */
export function parseMetaAndLinks(html) {
    const htmlMatch = /<html\b([^>]*)>/i.exec(html)
    const htmlLang = htmlMatch ? (parseTagAttrs(htmlMatch[1]).lang ?? '') : ''

    const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)
    const title = titleMatch ? decodeEntities(titleMatch[1]).trim() : ''

    /** @type {Record<string, string[]>} */
    const meta = {}
    for (const m of html.matchAll(/<meta\b([^>]*)>/gi)) {
        const attrs = parseTagAttrs(m[1])
        const key = (attrs.name || attrs.property || '').toLowerCase()
        if (!key) continue
        if (!meta[key]) meta[key] = []
        meta[key].push(attrs.content ?? '')
    }

    /** @type {Record<string, string>[]} */
    const links = []
    for (const m of html.matchAll(/<link\b([^>]*)>/gi)) {
        links.push(parseTagAttrs(m[1]))
    }

    /** @type {string[]} */
    const jsonLdScripts = []
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        const attrs = parseTagAttrs(m[1])
        if ((attrs.type || '').toLowerCase() === 'application/ld+json') {
            jsonLdScripts.push(m[2].trim())
        }
    }

    return { htmlLang, title, meta, links, jsonLdScripts }
}

/**
 * Checks `<h1>` count and skipped heading transitions in document order.
 * @param {string} html
 * @returns {{ h1Count: number, skipped: string[] }}
 */
export function checkHeadings(html) {
    const clean = stripNonContentBlocks(html)
    /** @type {number[]} */
    const levels = []
    for (const m of clean.matchAll(/<h([1-6])\b[^>]*>/gi)) {
        levels.push(Number(m[1]))
    }
    const h1Count = levels.filter((lvl) => lvl === 1).length
    /** @type {string[]} */
    const skipped = []
    for (let i = 1; i < levels.length; i += 1) {
        const prev = levels[i - 1]
        const next = levels[i]
        if (next > prev + 1) {
            skipped.push(`h${prev} -> h${next}`)
        }
    }
    return { h1Count, skipped }
}

/**
 * Counts `<img>` elements missing an `alt` attribute (empty `alt=""` is valid).
 * @param {string} html
 * @returns {number}
 */
export function checkImagesHaveAlt(html) {
    const clean = stripNonContentBlocks(html)
    let missing = 0
    for (const m of clean.matchAll(/<img\b([^>]*)>/gi)) {
        const attrs = parseTagAttrs(m[1])
        if (!Object.prototype.hasOwnProperty.call(attrs, 'alt')) {
            missing += 1
        }
    }
    return missing
}

/**
 * Validates `/sitemap.xml` and extracts site-relative paths.
 * @param {string} xml
 * @param {string} [siteUrl]
 * @returns {{ paths: string[], errors: string[] }}
 */
export function parseSitemapPaths(xml, siteUrl = DEFAULT_SITE_URL) {
    /** @type {string[]} */
    const errors = []
    /** @type {string[]} */
    const paths = []

    if (!/<urlset\b/i.test(xml)) {
        errors.push('Sitemap missing <urlset> root element')
        return { paths, errors }
    }

    const base = siteUrl.replace(/\/$/, '')
    const seen = new Set()

    for (const m of xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)) {
        const raw = decodeEntities(m[1]).trim()
        if (!raw) {
            errors.push('Sitemap contains an empty <loc>')
            continue
        }
        if (seen.has(raw)) {
            errors.push(`Sitemap contains duplicate URL: ${raw}`)
            continue
        }
        seen.add(raw)

        if (!raw.startsWith(base)) {
            errors.push(`Sitemap URL outside SITE_URL (${base}): ${raw}`)
            continue
        }
        const rel = raw.slice(base.length) || '/'
        if (rel === '/x' || rel.startsWith('/x/')) {
            errors.push(`Sitemap leaks admin route: ${rel}`)
        }
        if (rel === '/unauthorized' || rel.startsWith('/unauthorized/')) {
            errors.push(`Sitemap leaks unauthorized route: ${rel}`)
        }
        paths.push(rel)
    }

    if (paths.length === 0) {
        errors.push('Sitemap contains no <loc> entries')
    }

    return { paths, errors }
}

/**
 * Validates `/robots.txt`.
 * @param {string} text
 * @param {string} [siteUrl]
 * @returns {string[]}
 */
export function checkRobotsTxt(text, siteUrl = DEFAULT_SITE_URL) {
    /** @type {string[]} */
    const errors = []
    const expectedSitemap = `${siteUrl.replace(/\/$/, '')}/sitemap.xml`
    if (
        !new RegExp(`Sitemap:\\s*${escapeRegExp(expectedSitemap)}`, 'i').test(
            text
        )
    ) {
        errors.push(`robots.txt missing Sitemap: ${expectedSitemap}`)
    }
    if (!/Disallow:\s*\/x\//i.test(text)) {
        errors.push('robots.txt missing Disallow: /x/')
    }
    if (!/Allow:\s*\/api\/images\//i.test(text)) {
        errors.push('robots.txt missing Allow: /api/images/')
    }
    return errors
}

/**
 * Validates `/rss.xml`.
 * @param {string} xml
 * @param {string} [siteUrl]
 * @returns {string[]}
 */
export function checkRssXml(xml, siteUrl = DEFAULT_SITE_URL) {
    /** @type {string[]} */
    const errors = []
    const expectedSelf = `${siteUrl.replace(/\/$/, '')}/rss.xml`
    if (!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml)) {
        errors.push('RSS feed missing <rss> or <channel>')
    }
    if (!xml.includes('rel="self"') || !xml.includes(expectedSelf)) {
        errors.push(`RSS feed missing atom:link rel="self" for ${expectedSelf}`)
    }
    return errors
}

/**
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * @param {string} path
 * @returns {boolean}
 */
function requiresJsonLd(path) {
    return (
        path === '/' ||
        path === '/about' ||
        path === '/w/tags' ||
        path.startsWith('/w/') ||
        path.startsWith('/l/')
    )
}

/**
 * Audits rendered HTML for a public route.
 * @param {string} path
 * @param {string} html
 * @param {string} [siteUrl]
 * @returns {{ errors: string[], warnings: string[], title: string }}
 */
export function checkPublicHtml(path, html, siteUrl = DEFAULT_SITE_URL) {
    /** @type {string[]} */
    const errors = []
    /** @type {string[]} */
    const warnings = []
    const base = siteUrl.replace(/\/$/, '')

    const { htmlLang, title, meta, links, jsonLdScripts } =
        parseMetaAndLinks(html)

    if (htmlLang !== 'en') {
        errors.push(`Expected <html lang="en">, got "${htmlLang || 'missing'}"`)
    }

    if (!title) {
        errors.push('Missing <title>')
    } else if (title.length > 65) {
        warnings.push(`Title is ${title.length} chars (> 65): "${title}"`)
    }

    const description = (meta.description?.[0] ?? '').trim()
    if (!description) {
        errors.push('Missing <meta name="description">')
    } else if (description.length < 30 || description.length > 160) {
        warnings.push(
            `Description length is ${description.length} chars (target 30–160)`
        )
    }

    const canonical =
        links.find((l) => (l.rel || '').toLowerCase() === 'canonical')?.href ??
        ''
    const expectedCanonical = path === '/' ? base : `${base}${path}`
    const canonicalMatches =
        path === '/'
            ? canonical === base || canonical === `${base}/`
            : canonical === expectedCanonical
    if (!canonical) {
        errors.push('Missing <link rel="canonical">')
    } else if (!canonicalMatches) {
        errors.push(
            `Canonical mismatch: expected "${expectedCanonical}", got "${canonical}"`
        )
    }

    const hasRssAlternate = links.some(
        (l) =>
            (l.rel || '').toLowerCase() === 'alternate' &&
            (l.type || '').toLowerCase() === 'application/rss+xml'
    )
    if (!hasRssAlternate) {
        errors.push('Missing <link rel="alternate" type="application/rss+xml">')
    }

    for (const key of [
        'og:title',
        'og:description',
        'og:url',
        'og:image',
        'twitter:card',
        'twitter:image',
    ]) {
        if (!(meta[key]?.[0] ?? '').trim()) {
            errors.push(`Missing meta tag: ${key}`)
        }
    }

    const robotsMeta = (meta.robots ?? []).join(',').toLowerCase()
    if (robotsMeta.includes('noindex')) {
        errors.push(`Public page unexpectedly contains noindex (${robotsMeta})`)
    }

    if (requiresJsonLd(path) && jsonLdScripts.length === 0) {
        errors.push(
            'Missing expected JSON-LD <script type="application/ld+json">'
        )
    }
    for (let i = 0; i < jsonLdScripts.length; i += 1) {
        try {
            const parsed = JSON.parse(jsonLdScripts[i])
            if (
                !parsed ||
                typeof parsed !== 'object' ||
                !parsed['@context'] ||
                (!parsed['@type'] && !parsed['@graph'])
            ) {
                errors.push(
                    `JSON-LD block #${i + 1} missing @context or @type/@graph`
                )
            }
        } catch (err) {
            errors.push(
                `Invalid JSON-LD block #${i + 1}: ${err instanceof Error ? err.message : String(err)}`
            )
        }
    }

    const { h1Count, skipped } = checkHeadings(html)
    if (h1Count !== 1) {
        errors.push(`Expected 1 <h1>, found ${h1Count}`)
    }
    if (skipped.length > 0) {
        errors.push(`Skipped heading level(s): ${skipped.join(', ')}`)
    }

    const missingAlt = checkImagesHaveAlt(html)
    if (missingAlt > 0) {
        errors.push(
            `Found ${missingAlt} <img> element(s) missing alt attribute`
        )
    }

    if (path === '/w' && /<span\b[^>]*\brole=["']link["']/i.test(html)) {
        errors.push('Found non-crawlable <span role="link"> on /w')
    }

    return { errors, warnings, title }
}

/**
 * @param {string[]} argv
 */
function parseCliArgs(argv) {
    let baseUrl = DEFAULT_BASE_URL
    let siteUrl = DEFAULT_SITE_URL
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i]
        if (arg === '--site-url' && argv[i + 1]) {
            siteUrl = argv[i + 1]
            i += 1
        } else if (!arg.startsWith('-')) {
            baseUrl = arg
        }
    }
    return {
        baseUrl: baseUrl.replace(/\/$/, ''),
        siteUrl: siteUrl.replace(/\/$/, ''),
    }
}

/**
 * Runs the full SSR SEO audit against a live server.
 * @param {string[]} [argv]
 * @returns {Promise<number>}
 */
export async function main(argv = process.argv.slice(2)) {
    const { baseUrl, siteUrl } = parseCliArgs(argv)
    let failures = 0
    let warningsCount = 0

    /**
     * @param {'PASS' | 'WARN' | 'FAIL'} level
     * @param {string} target
     * @param {string} message
     */
    function log(level, target, message) {
        if (level === 'FAIL') failures += 1
        if (level === 'WARN') warningsCount += 1
        console.log(`[${level}] ${target} — ${message}`)
    }

    console.log(`SEO check against ${baseUrl} (SITE_URL=${siteUrl})\n`)

    // 1. /robots.txt
    const robotsRes = await fetch(`${baseUrl}/robots.txt`)
    const robotsText = await robotsRes.text()
    const robotsErrors =
        robotsRes.status === 200
            ? checkRobotsTxt(robotsText, siteUrl)
            : [`Expected status 200, got ${robotsRes.status}`]
    if (robotsErrors.length > 0) {
        for (const err of robotsErrors) log('FAIL', '/robots.txt', err)
    } else {
        log('PASS', '/robots.txt', '200 OK with valid directives & sitemap')
    }

    // 2. /sitemap.xml
    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`)
    const sitemapXml = await sitemapRes.text()
    /** @type {string[]} */
    let sitemapPaths = []
    if (sitemapRes.status !== 200) {
        log(
            'FAIL',
            '/sitemap.xml',
            `Expected status 200, got ${sitemapRes.status}`
        )
    } else {
        const parsed = parseSitemapPaths(sitemapXml, siteUrl)
        sitemapPaths = parsed.paths
        if (parsed.errors.length > 0) {
            for (const err of parsed.errors) log('FAIL', '/sitemap.xml', err)
        } else {
            log('PASS', '/sitemap.xml', `200 OK (${sitemapPaths.length} URLs)`)
        }
    }

    // 3. /rss.xml
    const rssRes = await fetch(`${baseUrl}/rss.xml`)
    const rssXml = await rssRes.text()
    const rssType = rssRes.headers.get('content-type') ?? ''
    const rssErrors = []
    if (rssRes.status !== 200) {
        rssErrors.push(`Expected status 200, got ${rssRes.status}`)
    }
    if (!rssType.includes('application/rss+xml')) {
        rssErrors.push(`Unexpected content-type: ${rssType || 'missing'}`)
    }
    rssErrors.push(...checkRssXml(rssXml, siteUrl))
    if (rssErrors.length > 0) {
        for (const err of rssErrors) log('FAIL', '/rss.xml', err)
    } else {
        log('PASS', '/rss.xml', '200 OK valid RSS 2.0 XML')
    }

    // 4. /manifest.webmanifest
    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`)
    if (manifestRes.status !== 200) {
        log(
            'FAIL',
            '/manifest.webmanifest',
            `Expected status 200, got ${manifestRes.status}`
        )
    } else {
        try {
            const manifest = await manifestRes.json()
            if (
                !manifest?.name ||
                manifest?.start_url !== '/' ||
                !Array.isArray(manifest?.icons) ||
                manifest.icons.length === 0
            ) {
                log(
                    'FAIL',
                    '/manifest.webmanifest',
                    'Manifest missing name, start_url "/", or icons'
                )
            } else {
                log(
                    'PASS',
                    '/manifest.webmanifest',
                    `200 OK (${manifest.icons.length} icons)`
                )
            }
        } catch {
            log('FAIL', '/manifest.webmanifest', 'Invalid JSON response')
        }
    }

    // 5. /og
    const ogRes = await fetch(`${baseUrl}/og?title=Dir-diare`)
    const ogType = ogRes.headers.get('content-type') ?? ''
    const ogCache = ogRes.headers.get('cache-control') ?? ''
    if (ogRes.status !== 200 || !ogType.includes('image/png') || !ogCache) {
        log(
            'FAIL',
            '/og?title=Dir-diare',
            `status=${ogRes.status}, type=${ogType || 'missing'}, cache-control=${ogCache || 'missing'}`
        )
    } else {
        log('PASS', '/og?title=Dir-diare', `200 image/png (${ogCache})`)
    }

    // 6. API X-Robots-Tag
    for (const apiPath of ['/api/posts', '/api/health']) {
        const res = await fetch(`${baseUrl}${apiPath}`)
        const xRobots = (res.headers.get('x-robots-tag') ?? '').toLowerCase()
        if (!xRobots.includes('noindex')) {
            log(
                'FAIL',
                apiPath,
                `Expected X-Robots-Tag noindex, got "${xRobots || 'missing'}"`
            )
        } else {
            log('PASS', apiPath, `X-Robots-Tag: ${xRobots}`)
        }
    }

    // 7. Public pages
    const publicPaths = Array.from(
        new Set([...STATIC_PUBLIC_PATHS, ...sitemapPaths])
    )
    /** @type {Map<string, string>} */
    const seenTitles = new Map()

    for (const path of publicPaths) {
        const res = await fetch(`${baseUrl}${path}`)
        if (res.status !== 200) {
            log('FAIL', path, `Expected status 200, got ${res.status}`)
            continue
        }
        const html = await res.text()
        const { errors, warnings, title } = checkPublicHtml(path, html, siteUrl)
        if (title) {
            const previous = seenTitles.get(title)
            if (previous) {
                errors.push(
                    `Duplicate <title> "${title}" (also on ${previous})`
                )
            } else {
                seenTitles.set(title, path)
            }
        }
        for (const warn of warnings) log('WARN', path, warn)
        if (errors.length > 0) {
            for (const err of errors) log('FAIL', path, err)
        } else {
            log('PASS', path, `200 OK — "${title}"`)
        }
    }

    // 8. /unauthorized
    const unauthRes = await fetch(`${baseUrl}/unauthorized`)
    const unauthHtml = await unauthRes.text()
    const unauthMeta = parseMetaAndLinks(unauthHtml)
    const unauthHeadings = checkHeadings(unauthHtml)
    const unauthRobots = (unauthMeta.meta.robots ?? []).join(',').toLowerCase()
    if (
        unauthRes.status !== 200 ||
        !unauthRobots.includes('noindex') ||
        unauthHeadings.h1Count !== 1
    ) {
        log(
            'FAIL',
            '/unauthorized',
            `status=${unauthRes.status}, robots="${unauthRobots}", h1=${unauthHeadings.h1Count}`
        )
    } else {
        log('PASS', '/unauthorized', '200 OK with noindex and 1 <h1>')
    }

    // 9. Missing detail pages (true SSR 404 via proxy.ts)
    for (const missingPath of [
        '/w/definitely-missing-seo-check',
        '/l/definitely-missing-seo-check',
    ]) {
        const res = await fetch(`${baseUrl}${missingPath}`)
        const html = await res.text()
        const meta = parseMetaAndLinks(html)
        const headings = checkHeadings(html)
        const robotsMeta = (meta.meta.robots ?? []).join(',').toLowerCase()
        if (
            res.status !== 404 ||
            !robotsMeta.includes('noindex') ||
            headings.h1Count !== 1 ||
            !html.includes('Not Found')
        ) {
            log(
                'FAIL',
                missingPath,
                `status=${res.status}, robots="${robotsMeta}", h1=${headings.h1Count}, hasNotFound=${html.includes('Not Found')}`
            )
        } else {
            log(
                'PASS',
                missingPath,
                '404 SSR Not Found page with noindex and 1 <h1>'
            )
        }
    }

    console.log(
        `\nSummary: ${failures} failure(s), ${warningsCount} warning(s)`
    )
    return failures === 0 ? 0 : 1
}

if (
    process.argv[1] &&
    pathToFileURL(process.argv[1]).href === import.meta.url
) {
    main()
        .then((code) => process.exit(code))
        .catch((err) => {
            console.error(err)
            process.exit(1)
        })
}
