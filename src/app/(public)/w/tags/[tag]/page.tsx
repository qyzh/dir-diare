import { notFound } from 'next/navigation'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getTagBySlug, getAllTags } from '@/lib/server/content/tags'
import Footer from '@/components/shell/footer'
import { JournalPostRow } from '@/components/article/journal-post-row'
import { tagIcon } from '@/lib/shared/tag-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Metadata } from 'next'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import { formatDate } from '@/lib/shared/utils'

async function getTagWithPosts(slug: string) {
    const tagDoc = await getTagBySlug(slug)
    if (!tagDoc) return null
    const allPosts = await getAllPublishedPosts()
    const posts = allPosts.filter((p) => p.tags?.includes(tagDoc.name))
    // A Tag with no published Posts is treated as not found.
    return posts.length > 0 ? { tagDoc, posts } : null
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ tag: string }>
}): Promise<Metadata> {
    const { tag } = await params
    const found = await getTagWithPosts(tag)
    if (!found) return { title: 'Tag not found' }
    const { tagDoc } = found
    return {
        title: `#${tagDoc.name} — Journal`,
        description: `Posts tagged with ${tagDoc.name}`,
        alternates: { canonical: `/w/tags/${tag}` },
    }
}

export async function generateStaticParams() {
    const [tags, posts] = await Promise.all([
        getAllTags(),
        getAllPublishedPosts(),
    ])
    return tags
        .filter((t) => posts.some((p) => p.tags?.includes(t.name)))
        .map((t) => ({ tag: t.slug }))
}

export const dynamicParams = true
export const revalidate = 3600

export default async function TagPage({
    params,
}: {
    params: Promise<{ tag: string }>
}) {
    const { tag } = await params
    const found = await getTagWithPosts(tag)
    if (!found) notFound()
    const { tagDoc, posts } = found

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
