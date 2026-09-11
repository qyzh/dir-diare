import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllPublishedPosts } from '@/lib/posts'
import { getTagBySlug, getAllTags } from '@/lib/tags'
import { formatDate } from '@/lib/utils'
import Footer from '@/components/footer'
import { tagIcon } from '@/lib/tag-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Calendar01Icon } from '@hugeicons/core-free-icons'
import type { Metadata } from 'next'
import { TStagger, TStaggerLine } from '@/components/t-stagger'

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
            <section className="mb-4">
                <TStagger delay={80}>
                    <TStaggerLine
                        index={1}
                        className="text-xl mb-1 leading-none flex items-center gap-1"
                    >
                        <span className="flex items-center gap-1">
                            {TagIcon && (
                                <HugeiconsIcon
                                    icon={TagIcon}
                                    size={18}
                                    className="-translate-y-px"
                                />
                            )}
                            {tagDoc.name}
                        </span>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-neutral-500 font-normal block"
                    >
                        {tagDoc.description
                            ? tagDoc.description
                            : `${posts.length} ${posts.length === 1 ? 'entry' : 'entries'} tagged with ${tagDoc.name}`}
                    </TStaggerLine>
                </TStagger>
                {tagDoc.description && (
                    <p className="text-sm text-text-muted mt-1 opacity-60">
                        {posts.length}{' '}
                        {posts.length === 1 ? 'entry' : 'entries'}
                    </p>
                )}
            </section>

            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    <div>
                        {posts.map((post) => (
                            <Link
                                key={post._id}
                                href={`/w/${post.slug}`}
                                className="group block py-4"
                            >
                                <div className="flex items-center gap-4 mt-2">
                                    <div className="flex items-center gap-1.5 leading-none text-[0.7rem] tracking-[0.1em] uppercase text-text-muted">
                                        <HugeiconsIcon
                                            icon={Calendar01Icon}
                                            size={14}
                                            className="-translate-y-[0.5px]"
                                        />
                                        <span>
                                            {formatDate(post.publishedAt)}
                                        </span>
                                    </div>
                                </div>
                                <h2 className="font-serif text-xl text-text-main group-hover:text-accent mb-2">
                                    {post.title}
                                </h2>
                                {post.summary && (
                                    <p className="text-sm text-text-mid">
                                        {post.summary}
                                    </p>
                                )}
                            </Link>
                        ))}
                        {posts.length === 0 && (
                            <p className="text-text-muted text-sm p-7 bg-bg">
                                No posts with this tag yet.
                            </p>
                        )}
                    </div>
                </TStaggerLine>
            </TStagger>

            <Footer />
        </main>
    )
}
