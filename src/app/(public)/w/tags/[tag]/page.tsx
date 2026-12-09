import { notFound } from 'next/navigation'
import {
    getTagPage,
    getTagsWithPublishedPosts,
} from '@/lib/server/content/tags'
import Footer from '@/components/shell/footer'
import { JournalPostRow } from '@/components/article/journal-post-row'
import { tagIcon } from '@/lib/shared/tag-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Metadata } from 'next'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import { BreadcrumbJsonLd } from '@/components/article/json-ld'
import { formatDate } from '@/lib/shared/utils'
import { buildPageMetadata } from '@/lib/shared/seo'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ tag: string }>
}): Promise<Metadata> {
    const { tag } = await params
    const found = await getTagPage(tag)
    if (!found) {
        return {
            title: 'Tag Not Found',
            robots: { index: false, follow: false },
        }
    }
    const tagDoc = found.tag
    const description =
        tagDoc.description || `Journal entries tagged ${tagDoc.name}.`
    return buildPageMetadata({
        title: `#${tagDoc.name} — Journal`,
        description,
        path: `/w/tags/${tagDoc.slug}`,
        ogTitle: `#${tagDoc.name}`,
        ogSummary: description,
    })
}

export async function generateStaticParams() {
    const tags = await getTagsWithPublishedPosts()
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
    const found = await getTagPage(tag)
    if (!found) notFound()
    const { tag: tagDoc, posts } = found

    const TagIcon = tagDoc.icon ? tagIcon(tagDoc.icon) : null

    return (
        <>
            <main>
                <BreadcrumbJsonLd
                    items={[
                        { name: 'Home', path: '/' },
                        { name: 'Journal', path: '/w' },
                        { name: 'Tags', path: '/w/tags' },
                        {
                            name: `#${tagDoc.name}`,
                            path: `/w/tags/${tagDoc.slug}`,
                        },
                    ]}
                />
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
                        <div className="post-list mt-2">
                            {posts.map((post) => (
                                <JournalPostRow key={post._id} post={post} />
                            ))}
                        </div>
                    </TStaggerLine>
                </TStagger>
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
