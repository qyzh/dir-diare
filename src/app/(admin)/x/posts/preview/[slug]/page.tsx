import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getViewer, requireAdminSession } from '@/lib/server/auth/admin-auth'
import { getRelatedPosts, getVisiblePost } from '@/lib/server/content/posts'
import PostRenderer from '@/components/article/post-renderer'
import SiteShell from '@/components/shell/site-shell'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params
    // Metadata can resolve beside the layout's guard, so it checks on its own:
    // a draft title is read only for the admin.
    const viewer = await getViewer()
    const post = viewer.isAdmin ? await getVisiblePost(slug, viewer) : null
    return {
        title: post?.title ?? 'Preview',
        robots: { index: false, follow: false },
    }
}

/**
 * Opens a Post, draft or published, the way the public site shows it. This is
 * the only place a draft renders: `/w/<slug>` shows published Posts alone.
 */
export default async function PostPreviewPage({ params }: Props) {
    const { slug } = await params
    await requireAdminSession(`/x/posts/preview/${slug}`)

    const post = await getVisiblePost(slug, { isAdmin: true })
    if (!post) notFound()

    const relatedPosts = await getRelatedPosts(post.tags, post.slug)

    // Same frame as the public layout, so the preview looks like the site.
    return (
        <>
            <SiteShell />
            <div className="m-auto max-w-(--page-max) px-(--page-gutter) py-(--page-block)">
                <PostRenderer
                    post={post}
                    relatedPosts={relatedPosts}
                    isDraftPreview={post.status !== 'published'}
                />
            </div>
        </>
    )
}
