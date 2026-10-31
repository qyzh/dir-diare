import { notFound } from 'next/navigation'
import { getAllPublishedPosts } from '@/lib/posts'
import { getTagBySlug, getAllTags } from '@/lib/tags'
import Footer from '@/components/footer'
import { JournalPostRow } from '@/components/journal-post-row'
import { tagIcon } from '@/lib/tag-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Metadata } from 'next'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { PageHeader } from '@/components/page-header'
import { formatDate } from '@/lib/utils'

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
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-3">
                        {TagIcon && (
                            <HugeiconsIcon
                                icon={TagIcon}
                                size={40}
                                className="shrink-0 text-accent"
                            />
                        )}
                        {tagDoc.name}
                    </span>
                }
                sprite={{ src: '/images/dirpen.png', width: 32, height: 34 }}
                description={
                    tagDoc.description ||
                    `Journal entries tagged ${tagDoc.name}.`
                }
                note={
                    posts[0]
                        ? `the latest on ${formatDate(posts[0].publishedAt)}`
                        : null
                }
                command={`ls -t ~/w/tags/${tagDoc.slug}`}
                count={`${posts.length} ${posts.length === 1 ? 'entry' : 'entries'}`}
            />
            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    <div className="mt-2">
                        {posts.map((post) => (
                            <JournalPostRow key={post._id} post={post} />
                        ))}
                        {posts.length === 0 && (
                            <p className="mt-4 text-sm text-text-muted">
                                No entries with this tag yet.
                            </p>
                        )}
                    </div>
                </TStaggerLine>
            </TStagger>

            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
