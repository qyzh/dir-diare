import Link from 'next/link'
import type { Metadata } from 'next'
import { HugeiconsIcon } from '@hugeicons/react'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getTagsWithPublishedPosts } from '@/lib/server/content/tags'
import { tagIcon } from '@/lib/shared/tag-icons'
import { buildPageMetadata } from '@/lib/shared/seo'
import { PageHeader } from '@/components/shell/page-header'
import { BreadcrumbJsonLd } from '@/components/article/json-ld'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import Footer from '@/components/shell/footer'

export const revalidate = 3600

const TAGS_DESCRIPTION = 'Topics and tags across journal entries on Dir-diare.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Tags — Journal',
    description: TAGS_DESCRIPTION,
    path: '/w/tags',
    ogTitle: 'Tags',
    ogSummary: TAGS_DESCRIPTION,
})

export default async function TagsIndexPage() {
    const [tags, posts] = await Promise.all([
        getTagsWithPublishedPosts(),
        getAllPublishedPosts(),
    ])

    const counts = new Map<string, number>()
    for (const post of posts) {
        for (const tag of post.tags ?? []) {
            counts.set(tag, (counts.get(tag) ?? 0) + 1)
        }
    }

    return (
        <>
            <main>
                <BreadcrumbJsonLd
                    items={[
                        { name: 'Home', path: '/' },
                        { name: 'Journal', path: '/w' },
                        { name: 'Tags', path: '/w/tags' },
                    ]}
                />
                <PageHeader
                    title="Tags"
                    description="Topics and tags across journal entries."
                    command="ls ~/w/tags"
                    count={`${tags.length} ${tags.length === 1 ? 'tag' : 'tags'}`}
                />
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="mt-2">
                            {tags.map((tag) => {
                                const Icon = tag.icon ? tagIcon(tag.icon) : null
                                const count = counts.get(tag.name) ?? 0
                                return (
                                    <Link
                                        key={tag._id}
                                        href={`/w/tags/${tag.slug}`}
                                        className="journal-row group block rounded-[3px] -mx-3 px-3 py-4 sm:-mx-4 sm:px-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
                                    >
                                        <span
                                            aria-hidden
                                            className="journal-row-dither"
                                        />
                                        <span className="journal-row-content">
                                            <span className="flex items-center justify-between gap-4">
                                                <h2 className="inline-flex items-center gap-2 text-2xl text-text-mid transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-visible:text-accent">
                                                    {Icon ? (
                                                        <HugeiconsIcon
                                                            icon={Icon}
                                                            size={18}
                                                            strokeWidth={1.5}
                                                            className="shrink-0 text-accent"
                                                        />
                                                    ) : null}
                                                    <span>{tag.name}</span>
                                                </h2>
                                                <span className="shrink-0 text-xs text-text-dim">
                                                    {count}{' '}
                                                    {count === 1
                                                        ? 'entry'
                                                        : 'entries'}
                                                </span>
                                            </span>
                                            {tag.description ? (
                                                <p className="mt-1 text-sm text-text-dim transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-text-main group-focus-visible:text-text-main">
                                                    {tag.description}
                                                </p>
                                            ) : null}
                                        </span>
                                    </Link>
                                )
                            })}
                            {tags.length === 0 && (
                                <p className="mt-4 text-sm text-text-muted">
                                    No tags yet.
                                </p>
                            )}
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
