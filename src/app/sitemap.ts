import { SITE_URL } from '@/lib/shared/constants'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getAllArtPosts } from '@/lib/server/content/art-posts'
import { getAllTags } from '@/lib/server/content/tags'

export default async function sitemap() {
    const [posts, artPosts, tags] = await Promise.all([
        getAllPublishedPosts(),
        getAllArtPosts(),
        getAllTags(),
    ])

    const now = new Date().toISOString()

    const staticRoutes = ['', '/about', '/w', '/n', '/l', '/m', '/g'].map(
        (route) => ({
            url: `${SITE_URL}${route}`,
            lastModified: now,
        })
    )

    const writingRoutes = posts.map((post) => ({
        url: `${SITE_URL}/w/${post.slug}`,
        lastModified: post.updatedAt || post.publishedAt || now,
    }))

    const artRoutes = artPosts.map((post) => ({
        url: `${SITE_URL}/l/${post.slug}`,
        lastModified: post.updatedAt || post.publishedAt || now,
    }))

    const tagRoutes = tags
        .filter((tag) => posts.some((post) => post.tags?.includes(tag.name)))
        .map((tag) => ({
            url: `${SITE_URL}/w/tags/${tag.slug}`,
            lastModified: now,
        }))

    return [...staticRoutes, ...writingRoutes, ...artRoutes, ...tagRoutes]
}
