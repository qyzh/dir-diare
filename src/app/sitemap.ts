import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/shared/constants'
import { toNoteDate } from '@/lib/shared/note-date'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getAllArtPosts } from '@/lib/server/content/art-posts'
import { getTagsWithPublishedPosts } from '@/lib/server/content/tags'
import { getAllNotes } from '@/lib/server/content/notes'
import { getAllSongs } from '@/lib/server/content/songs'

export const revalidate = 3600

function latestDate(
    values: Array<string | null | undefined>
): string | undefined {
    let bestMs = -Infinity
    for (const raw of values) {
        if (!raw) continue
        const ms = Date.parse(raw)
        if (!Number.isNaN(ms) && ms > bestMs) bestMs = ms
    }
    return Number.isFinite(bestMs) ? new Date(bestMs).toISOString() : undefined
}

function sitemapEntry(
    path: string,
    lastModified?: string
): MetadataRoute.Sitemap[number] {
    return {
        url: `${SITE_URL}${path}`,
        ...(lastModified ? { lastModified } : {}),
    }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [posts, artPosts, tags, notes, songs] = await Promise.all([
        getAllPublishedPosts(),
        getAllArtPosts(),
        getTagsWithPublishedPosts(),
        getAllNotes(),
        getAllSongs(),
    ])

    const latestW = latestDate(posts.map((p) => p.updatedAt || p.publishedAt))
    const latestL = latestDate(
        artPosts.map((p) => p.updatedAt || p.publishedAt)
    )
    const latestN = latestDate(notes.map((n) => toNoteDate(n.date)))
    const latestM = latestDate(songs.map((s) => s.date))
    const latestHome = latestDate([latestW, latestL, latestN, latestM])

    const staticRoutes = [
        sitemapEntry('', latestHome),
        sitemapEntry('/about'),
        sitemapEntry('/w', latestW),
        sitemapEntry('/w/tags', latestW),
        sitemapEntry('/n', latestN),
        sitemapEntry('/l', latestL),
        sitemapEntry('/m', latestM),
        sitemapEntry('/g'),
    ]

    const writingRoutes = posts.map((post) =>
        sitemapEntry(
            `/w/${post.slug}`,
            latestDate([post.updatedAt, post.publishedAt])
        )
    )

    const artRoutes = artPosts.map((post) =>
        sitemapEntry(
            `/l/${post.slug}`,
            latestDate([post.updatedAt, post.publishedAt])
        )
    )

    const tagRoutes = tags.map((tag) =>
        sitemapEntry(
            `/w/tags/${tag.slug}`,
            latestDate(
                posts
                    .filter((p) => p.tags?.includes(tag.name))
                    .map((p) => p.updatedAt || p.publishedAt)
            )
        )
    )

    return [...staticRoutes, ...writingRoutes, ...artRoutes, ...tagRoutes]
}
