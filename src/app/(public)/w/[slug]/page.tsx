import {
    getPostBySlug,
    getAllPublishedPosts,
    getRelatedPosts,
} from '@/lib/posts'
import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { isAdminSession } from '@/lib/admin-auth'
import { SITE_URL } from '@/lib/constants'
import PostRenderer from '@/components/post-renderer'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>
}): Promise<Metadata> {
    const { slug } = await params
    const post = await getPostBySlug(slug)

    if (!post) {
        return {
            title: 'Post Not Found',
            description: 'The requested post could not be found',
        }
    }

    // SECURITY: must check status — caller-gated (plan Q1-B, Q4)
    if (post.status !== 'published') {
        const session = await getServerSession(authOptions)
        // Fail-closed via isAdminSession: missing/empty env denies preview.
        const isAuthor = isAdminSession(session)
        if (!isAuthor) {
            return {
                title: 'Post Not Found',
                description: 'The requested post could not be found',
            }
        }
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
    const clampForOg = (s: string) => {
        const t = s.trim().replace(/\s+/g, ' ')
        if (t.length <= 140) return t
        const sliced = t.slice(0, 140)
        const idx = sliced.lastIndexOf(' ')
        return (idx > 80 ? sliced.slice(0, idx) : sliced) + '\u2026'
    }
    const ogParams = new URLSearchParams({ title: post.title })
    if (post.summary?.trim()) ogParams.set('summary', clampForOg(post.summary))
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
    const post = await getPostBySlug(slug)

    if (!post) {
        notFound()
    }

    // SECURITY: must check status — caller-gated (plan Q1-B, Q2-A)
    const session = await getServerSession(authOptions)
    // Fail-closed via isAdminSession: missing/empty env denies preview.
    const isAuthor = isAdminSession(session)
    if (post.status !== 'published' && !isAuthor) {
        notFound()
    }
    const isDraftPreview = post.status !== 'published'

    const relatedPosts = await getRelatedPosts(post.tags, post.slug)

    return (
        <PostRenderer
            post={post}
            type="writing"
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
