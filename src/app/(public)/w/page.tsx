import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { getAllTags } from '@/lib/server/content/tags'
import type { Metadata } from 'next'
import Footer from '@/components/shell/footer'
import { JournalPostRow } from '@/components/article/journal-post-row'
import CardTagLinks from './_components/CardTagLinks'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import { formatDate } from '@/lib/shared/utils'
import { buildPageMetadata } from '@/lib/shared/seo'

const JOURNAL_DESCRIPTION =
    'Notes on building things, reading things, and the slow accumulation of days.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Journal',
    description: JOURNAL_DESCRIPTION,
    path: '/w',
    ogSummary: JOURNAL_DESCRIPTION,
})

export const revalidate = 86400

export default async function Page() {
    const [posts, tagData] = await Promise.all([
        getAllPublishedPosts(),
        getAllTags(),
    ])

    return (
        <>
            <main>
                <PageHeader
                    title="Journal"
                    celestial="moon"
                    description="Notes on building things, reading things, and the slow accumulation of days."
                    note={
                        posts[0]
                            ? `the latest on ${formatDate(posts[0].publishedAt)}`
                            : null
                    }
                    command="ls -t ~/w"
                    count={`${posts.length} ${posts.length === 1 ? 'entry' : 'entries'}`}
                />
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="post-list mt-2">
                            {posts.map((post) => (
                                <JournalPostRow
                                    key={post._id}
                                    post={post}
                                    tagsNode={
                                        post.tags && post.tags.length > 0 ? (
                                            <CardTagLinks
                                                key="tags"
                                                tags={post.tags}
                                                tagData={tagData}
                                            />
                                        ) : undefined
                                    }
                                />
                            ))}
                            {posts.length === 0 && (
                                <p className="mt-4 text-sm text-text-muted">
                                    No entries yet. The first one is still being
                                    written.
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
