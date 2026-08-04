import Link from 'next/link'
import { getAllPublishedPosts } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import Footer from '@/components/footer'
import type { Metadata } from 'next'
import { ExternalLink } from 'pixelarticons/react'
import { SITE_URL } from '@/lib/constants'

export const metadata: Metadata = {
    title: { absolute: 'Dir-diare' },
    description: 'A personal journal. Notes on building things, reading things, and the slow accumulation of days.',
    alternates: { canonical: '/' },
    openGraph: {
        title: 'Dir-diare',
        description: 'A personal journal. Notes on building things, reading things, and the slow accumulation of days.',
        url: SITE_URL,
        type: 'website',
    },
}

export default async function Page() {
    const posts = await getAllPublishedPosts()
    const recent = posts.slice(0, 5)

    return (
        <main>
            {/* About */}
            <section id="about">
                <h2 className="text-xl pb-6">Dir-diare</h2>
                <p className="text-sm text-neutral-500">
                    This is a personal space — part journal, part notebook, part
                    archive. Written slowly, published irregularly
          <Link href="/about"><ExternalLink className='inline-block text-neutral-200 hover:text-neutral-100 pl-0.5 pb-1 size-4'/></Link>
                </p>
            </section>
            {/* Journal */}
            <section id="journal">
                <h2 className="text-xl py-6">Journal</h2>
                {recent.length > 0 ? (
                    <div>
                        {recent.map((post, i) => (
                            <Link
                                key={post._id}
                                href={`/w/${post.slug}`}
                className="group py-4 block"
                            >
                                <p className="text-sm text-neutral-400 mb-1">
                                    {formatDate(post.publishedAt, false, 'short')}
                                </p>
                                <h2 className="text-2xl text-neutral-400 group-hover:text-neutral-200">{post.title}</h2>
                                {post.summary && (
                                    <p className="text-sm text-neutral-500">{post.summary}</p>
                                )}
                            </Link>
                        ))}
                    </div>
                ) : (
                    <p className="text-text-muted text-sm">
                        No entries yet.
                    </p>
                )}
            </section>
            <Footer />
        </main>
    )
}
