import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getAllArtPosts } from '@/lib/server/content/art-posts'
import { buildRssXml, type RssItem } from '@/lib/shared/rss'

export const revalidate = 3600

export async function GET() {
    const [posts, artPosts] = await Promise.all([
        getAllPublishedPosts(),
        getAllArtPosts(),
    ])

    const items: RssItem[] = [
        ...posts.map((post) => ({
            title: post.title,
            path: `/w/${post.slug}`,
            publishedAt: post.publishedAt,
            summary: post.summary,
            tags: post.tags,
            section: 'Journal' as const,
        })),
        ...artPosts.map((project) => ({
            title: project.title,
            path: `/l/${project.slug}`,
            publishedAt: project.publishedAt,
            summary: project.summary,
            tags: project.tags,
            section: 'Projects' as const,
        })),
    ]

    return new Response(buildRssXml(items), {
        headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control':
                'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        },
    })
}
