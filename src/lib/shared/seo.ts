import type { Metadata } from 'next'
import { SITE_URL } from './constants'
import { clampSummary } from './share-source'

export const SITE_NAME = 'Dir-diare'
export const SITE_LOCALE = 'en_US'
export const DEFAULT_DESCRIPTION =
    'A personal journal. Notes on building things, reading things, and the slow accumulation of days.'
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630
export const RSS_ALTERNATE_TYPES = {
    'application/rss+xml': [
        { url: '/rss.xml', title: `${SITE_NAME} RSS Feed` },
    ],
}

export function absoluteUrl(pathOrUrl: string): string {
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
    const base = SITE_URL.replace(/\/$/, '')
    if (!pathOrUrl || pathOrUrl === '/') return base
    return `${base}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`
}

export function buildOgImageUrl({
    title,
    summary,
}: {
    title: string
    summary?: string
}): string {
    const params = new URLSearchParams({ title })
    const clamped = clampSummary(summary)
    if (clamped) params.set('summary', clamped)
    return `${SITE_URL}/og?${params.toString()}`
}

export function serializeJsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, '\\u003c')
}

export interface PageMetadataOptions {
    title?: string
    absoluteTitle?: string
    description: string
    path: string
    type?: 'website' | 'article'
    ogTitle?: string
    ogSummary?: string
    ogImage?: string
    ogImageAlt?: string
    publishedTime?: string
    modifiedTime?: string
    authors?: string[]
    tags?: string[]
}

export function buildPageMetadata({
    title,
    absoluteTitle,
    description,
    path,
    type = 'website',
    ogTitle,
    ogSummary,
    ogImage,
    ogImageAlt,
    publishedTime,
    modifiedTime,
    authors,
    tags,
}: PageMetadataOptions): Metadata {
    const resolvedOgTitle = ogTitle ?? absoluteTitle ?? title ?? SITE_NAME
    const imageUrl = ogImage
        ? absoluteUrl(ogImage)
        : buildOgImageUrl({ title: resolvedOgTitle, summary: ogSummary })
    const isGeneratedOg = imageUrl.startsWith(`${SITE_URL}/og`)

    const imageDescriptor = {
        url: imageUrl,
        ...(isGeneratedOg
            ? { width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT }
            : {}),
        alt: ogImageAlt ?? resolvedOgTitle,
    }

    const articleFields =
        type === 'article'
            ? {
                  ...(publishedTime ? { publishedTime } : {}),
                  ...(modifiedTime ? { modifiedTime } : {}),
                  ...(authors && authors.length > 0 ? { authors } : {}),
                  ...(tags && tags.length > 0 ? { tags } : {}),
              }
            : {}

    return {
        title: absoluteTitle ? { absolute: absoluteTitle } : title,
        description,
        alternates: { canonical: path, types: RSS_ALTERNATE_TYPES },
        openGraph: {
            title: resolvedOgTitle,
            description,
            url: absoluteUrl(path),
            siteName: SITE_NAME,
            locale: SITE_LOCALE,
            type,
            ...articleFields,
            images: [imageDescriptor],
        },
        twitter: {
            card: 'summary_large_image',
            title: resolvedOgTitle,
            description,
            images: [imageUrl],
        },
    }
}
