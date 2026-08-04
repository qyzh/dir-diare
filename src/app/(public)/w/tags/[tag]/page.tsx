import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllPublishedPosts } from '@/lib/posts'
import { getTagBySlug, getAllTags } from '@/lib/tags'
import { formatDate } from '@/lib/utils'
import Footer from '@/components/footer'
import { tagIcon } from '@/lib/tag-icons'
import { Calendar } from 'pixelarticons/react'
import type { Metadata } from 'next'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ tag: string }>
}): Promise<Metadata> {
    const { tag } = await params
    const tagDoc = await getTagBySlug(tag)
    if (!tagDoc) return { title: 'Tag not found' }
    return {
        title: `#${tagDoc.name} — Journal`,
        description: `Posts tagged with ${tagDoc.name}`,
        alternates: { canonical: `/w/tags/${tag}` },
    }
}

export async function generateStaticParams() {
    const tags = await getAllTags()
    return tags.map((t) => ({ tag: t.slug }))
}

export const dynamicParams = true
export const revalidate = 3600

export default async function TagPage({
    params,
}: {
    params: Promise<{ tag: string }>
}) {
    const { tag } = await params
    const tagDoc = await getTagBySlug(tag)
    if (!tagDoc) notFound()

    const allPosts = await getAllPublishedPosts()
    const posts = allPosts.filter((p) => p.tags?.includes(tagDoc.name))

    const TagIcon = tagDoc.icon ? tagIcon(tagDoc.icon) : null

    return (
        <main>
            <div className="mb-8">
                <Link href="/w" className="inline-flex items-center gap-1.5 text-sm text-text-dim hover:text-text-main mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M15 17h-2v-2h-2v-2H9v-2h2V9h2V7h2v10Z" />
                    </svg>
                    journal
                </Link>
                <h1 className="font-serif text-3xl text-text-main mb-1 flex items-center gap-2">
                    {TagIcon && <TagIcon width={28} height={28} />}
                    #{tagDoc.name}
                </h1>
                <p className="text-sm text-text-muted">
                    {tagDoc.description
                        ? tagDoc.description
                        : `${posts.length} ${posts.length === 1 ? 'entry' : 'entries'} tagged with ${tagDoc.name}`}
                </p>
                {tagDoc.description && (
                    <p className="text-sm text-text-muted mt-1 opacity-60">
                        {posts.length} {posts.length === 1 ? 'entry' : 'entries'}
                    </p>
                )}
            </div>

            <div className="py-12 px-[var(--page-pad)]">
                <div className="flex flex-col max-w-3xl mx-auto gap-px bg-line">
                    {posts.map((post) => (
                        <Link
                            key={post._id}
                            href={`/w/${post.slug}`}
                            className="block bg-bg-card p-6 border border-line hover:bg-bg-hover transition-colors"
                        >
                            <h2 className="font-serif text-xl text-text-main mb-2">{post.title}</h2>
                            {post.summary && (
                                <p className="text-sm text-text-mid">{post.summary}</p>
                            )}
                            <div className="flex items-center gap-4 mt-6">
                                <div className="flex items-center gap-1.5 text-[0.7rem] tracking-[0.1em] uppercase text-text-muted">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>{formatDate(post.publishedAt, false, 'short')}</span>
                                </div>
                                {post.tags && post.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {post.tags.map((t) => (
                                            <span
                                                key={t}
                                                className={`inline-flex items-center gap-1 border border-line px-2 py-0.5 text-xs text-text-muted ${t === tagDoc.name ? 'text-accent border-accent' : ''}`}
                                            >
                                                {t}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </Link>
                    ))}
                    {posts.length === 0 && (
                        <p className="text-text-muted text-sm p-7 bg-bg">
                            No posts with this tag yet.
                        </p>
                    )}
                </div>
            </div>

            <Footer />
        </main>
    )
}
