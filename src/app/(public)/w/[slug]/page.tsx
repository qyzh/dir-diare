import {
    getVisiblePost,
    getAllPublishedPosts,
    getRelatedPosts,
} from '@/lib/server/content/posts'
import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { getViewer } from '@/lib/server/auth/admin-auth'
import { SITE_URL } from '@/lib/shared/constants'
import { clampSummary } from '@/lib/shared/share-source'
import PostRenderer from '@/components/article/post-renderer'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>
}): Promise<Metadata> {
    const { slug } = await params
    // A draft comes back only for an admin viewer.
    const post = await getVisiblePost(slug, await getViewer())

    if (!post) {
        return {
            title: 'Post Not Found',
            description: 'The requested post could not be found',
        }
    }

    if (post.status !== 'published') {
        // draft preview for author — real title but noindex, no og leak beyond title
        return {
            title: post.title,
            description:
                post.summary ||
                `Read ${post.title} by ${post.author || 'qyzh'}`,
            robots: { index: false, follow: false },
            alternates: { canonical: `/w/${post.slug}` },
        }
    }

    const description =
        post.summary || `Read ${post.title} by ${post.author || 'qyzh'}`
    const ogParams = new URLSearchParams({ title: post.title })
    const ogSummary = clampSummary(post.summary)
    if (ogSummary) ogParams.set('summary', ogSummary)
    const ogImage = `${SITE_URL}/og?${ogParams.toString()}`

    return {
        title: post.title,
        description,
        alternates: { canonical: `/w/${post.slug}` },
        openGraph: {
            title: post.title,
            description,
            type: 'article',
            publishedTime: post.publishedAt,
            url: `${SITE_URL}/w/${post.slug}`,
            authors: [post.author || 'qyzh'],
            tags: post.tags,
            images: [{ url: ogImage }],
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description,
            images: [ogImage],
        },
    }
}

export default async function Page({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    const post = await getVisiblePost(slug, await getViewer())

    if (!post) {
        notFound()
    }
    const isDraftPreview = post.status !== 'published'

    const relatedPosts = await getRelatedPosts(post.tags, post.slug)

    return (
        <PostRenderer
            post={post}
            relatedPosts={relatedPosts}
            isDraftPreview={isDraftPreview}
        />
    )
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
