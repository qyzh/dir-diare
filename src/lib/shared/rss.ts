import { absoluteUrl, DEFAULT_DESCRIPTION, SITE_NAME } from './seo'
import { SITE_URL } from './constants'

export interface RssItem {
    title: string
    path: string
    publishedAt: string
    summary?: string
    tags?: string[]
    section: 'Journal' | 'Projects'
}

const XML_ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
}

export function escapeXml(value: string): string {
    return value.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch])
}

function toUtcDate(raw: string | undefined): string | undefined {
    if (!raw) return undefined
    const ms = Date.parse(raw)
    return Number.isNaN(ms) ? undefined : new Date(ms).toUTCString()
}

export function buildRssXml(items: RssItem[]): string {
    const sorted = [...items].sort((a, b) => {
        const ta = Date.parse(a.publishedAt)
        const tb = Date.parse(b.publishedAt)
        const va = Number.isNaN(ta) ? -Infinity : ta
        const vb = Number.isNaN(tb) ? -Infinity : tb
        return vb - va
    })

    const lastBuildDate = sorted
        .map((item) => toUtcDate(item.publishedAt))
        .find(Boolean)

    const itemsXml = sorted
        .map((item) => {
            const url = absoluteUrl(item.path)
            const pubDate = toUtcDate(item.publishedAt)
            const description = item.summary?.trim() || item.title
            const categories = [
                item.section,
                ...new Set((item.tags ?? []).filter(Boolean)),
            ]
                .map((cat) => `      <category>${escapeXml(cat)}</category>`)
                .join('\n')

            return [
                '    <item>',
                `      <title>${escapeXml(item.title)}</title>`,
                `      <link>${escapeXml(url)}</link>`,
                `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
                ...(pubDate ? [`      <pubDate>${pubDate}</pubDate>`] : []),
                `      <description>${escapeXml(description)}</description>`,
                categories,
                '    </item>',
            ].join('\n')
        })
        .join('\n')

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        `    <title>${escapeXml(SITE_NAME)}</title>`,
        `    <link>${escapeXml(SITE_URL)}</link>`,
        `    <description>${escapeXml(DEFAULT_DESCRIPTION)}</description>`,
        '    <language>en</language>',
        `    <atom:link href="${escapeXml(absoluteUrl('/rss.xml'))}" rel="self" type="application/rss+xml" />`,
        ...(lastBuildDate
            ? [`    <lastBuildDate>${lastBuildDate}</lastBuildDate>`]
            : []),
        ...(itemsXml ? [itemsXml] : []),
        '  </channel>',
        '</rss>',
        '',
    ].join('\n')
}
