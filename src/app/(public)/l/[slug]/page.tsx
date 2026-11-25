import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
    getArtPostBySlug,
    getAllArtPosts,
} from '@/lib/server/content/art-posts'
import ArtPostRenderer from '@/components/article/art-post-renderer'
import { AUTHORIZED_USER } from '@/lib/shared/constants'
import { buildPageMetadata } from '@/lib/shared/seo'

export async function generateStaticParams() {
    const posts = await getAllArtPosts()
    return posts.map((post) => ({ slug: post.slug }))
}

export const dynamicParams = true
export const revalidate = 86400

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>
}): Promise<Metadata> {
    const { slug } = await params
    const post = await getArtPostBySlug(slug)

    if (!post) {
        return {
            title: 'Project Not Found',
            description: 'The requested project could not be found',
            robots: { index: false, follow: false },
        }
    }

    const author = post.author || AUTHORIZED_USER
    const description = post.summary || `${post.title} — project by ${author}`

    return buildPageMetadata({
        title: post.title,
        description,
        path: `/l/${post.slug}`,
        type: 'article',
        ogSummary: post.summary,
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt || post.publishedAt,
        authors: [author],
        tags: post.tags,
    })
}
export default async function ArtPost({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    const post = await getArtPostBySlug(slug)

    if (!post) {
        notFound()
    }

    return <ArtPostRenderer post={post} />
}
