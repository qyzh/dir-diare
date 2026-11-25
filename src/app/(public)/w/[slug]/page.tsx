import {
    getPublishedPost,
    getAllPublishedPosts,
    getRelatedPosts,
} from '@/lib/server/content/posts'
import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { AUTHORIZED_USER } from '@/lib/shared/constants'
import { buildPageMetadata } from '@/lib/shared/seo'
import PostRenderer from '@/components/article/post-renderer'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>
}): Promise<Metadata> {
    const { slug } = await params
    const post = await getPublishedPost(slug)

    if (!post) {
        return {
            title: 'Post Not Found',
            description: 'The requested post could not be found',
            robots: { index: false, follow: false },
        }
    }

    const author = post.author || AUTHORIZED_USER
    const description = post.summary || `Read ${post.title} by ${author}`

    return buildPageMetadata({
        title: post.title,
        description,
        path: `/w/${post.slug}`,
        type: 'article',
        ogSummary: post.summary,
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt || post.publishedAt,
        authors: [author],
        tags: post.tags,
    })
}

export default async function Page({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    const post = await getPublishedPost(slug)

    if (!post) {
        notFound()
    }

    const relatedPosts = await getRelatedPosts(post.tags, post.slug)

    return <PostRenderer post={post} relatedPosts={relatedPosts} />
}

export async function generateStaticParams() {
    const posts = await getAllPublishedPosts()

    return posts
        .map((post) => {
            if (!post.slug) {
                console.warn(`Post without slug found: ${post._id}`)
                return null
            }
            return { slug: post.slug }
        })
        .filter(Boolean)
}

export const dynamicParams = true

export const revalidate = 86400
