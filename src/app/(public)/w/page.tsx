import { getAllPublishedPosts } from '@/lib/posts'
import { getAllTags } from '@/lib/tags'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { JournalPostRow } from '@/components/journal-post-row'
import CardTagLinks from './_components/CardTagLinks'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'Journal',
    description:
        'Notes on building things, reading things, and the slow accumulation of days.',
    alternates: { canonical: '/w' },
}

export const revalidate = 86400

export default async function Page() {
    const [posts, tagData] = await Promise.all([
        getAllPublishedPosts(),
        getAllTags(),
    ])

    return (
        <main>
            <div className="mb-8">
                <TStagger delay={80}>
                    <TStaggerLine
                        index={1}
                        className="font-serif text-3xl text-text-main mb-1"
                    >
                        <span className="inline-flex items-center gap-3">
                            <span>Journal</span>
                            <Image
                                src="/images/dirpen.png"
                                alt=""
                                width={32}
                                height={34}
                                className="h-10 w-10 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                                aria-hidden
                            />
                        </span>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-text-muted font-normal"
                    >
                        Notes on building things, reading things, and the slow
                        accumulation of days.
                    </TStaggerLine>
                </TStagger>
            </div>
            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    <div>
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
                            <p className="text-text-muted text-sm p-7 bg-bg">
                                No entries yet.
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
