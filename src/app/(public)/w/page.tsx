import Link from 'next/link'
import { getAllPublishedPosts } from '@/lib/posts'
import { getAllTags } from '@/lib/tags'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { Calendar } from 'pixelarticons/react'
import CardTagLinks from './_components/CardTagLinks'

export const metadata: Metadata = {
    title: 'Journal',
    description: 'Notes on building things, reading things, and the slow accumulation of days.',
    alternates: { canonical: '/w' },
}

export const revalidate = 86400

export default async function Page() {
    const [posts, tagData] = await Promise.all([getAllPublishedPosts(), getAllTags()])

    return (
        <main>
            <div>
                <div>
                    {posts.map((post, i) => (
                        <Link
                            key={post._id}
                            href={`/w/${post.slug}`}
                            className="group py-4 block"
                        >

                            <span className="flex items-center justify-between gap-4 text-xs">
                                <span className="flex items-center gap-1.5 tracking-[0.1em] text-neutral-500">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>{formatDate(post.publishedAt, false, 'short')}</span>
                                </span>
                                {post.tags && post.tags.length > 0 && (
                                    <CardTagLinks tags={post.tags} tagData={tagData} />
                                )}
                            </span>
                            <h2 className="text-2xl text-neutral-400 group-hover:text-neutral-200">{post.title}</h2>
                            {post.summary && (
                                <p className="text-sm text-neutral-500">{post.summary}</p>
                            )}

                        </Link>
                    ))}
                    {posts.length === 0 && (
                        <p className="text-text-muted text-sm p-7 bg-bg">
                            No entries yet.
                        </p>
                    )}
                </div>
            </div>

            <Footer />
        </main>
    )
}
