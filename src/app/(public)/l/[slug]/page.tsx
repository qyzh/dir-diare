import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
    getArtPostBySlug,
    getAllArtPosts,
} from '@/lib/server/content/art-posts'
import ArtPostRenderer from '@/components/article/art-post-renderer'
import { SITE_URL } from '@/lib/shared/constants'
import { clampSummary } from '@/lib/shared/share-source'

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
            title: 'Post Not Found',
            description: 'The requested post could not be found',
        }
    }

    const { title, publishedAt: publishedTime, summary } = post
    const description = summary || undefined
    const ogParams = new URLSearchParams({ title })
    const ogSummary = clampSummary(summary)
    if (ogSummary) ogParams.set('summary', ogSummary)
    const ogImage = `${SITE_URL}/og?${ogParams.toString()}`

    return {
        title,
        description,
        alternates: { canonical: `/l/${post.slug}` },
        openGraph: {
            title,
            description,
            type: 'article',
            publishedTime,
            url: `${SITE_URL}/l/${post.slug}`,
            images: [
                {
                    url: ogImage,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [ogImage],
        },
    }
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
