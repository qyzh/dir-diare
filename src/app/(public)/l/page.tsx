import Link from 'next/link'
import { getAllArtPosts } from '@/lib/artpost'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { formatDate } from '@/lib/utils'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'Art',
    description: 'A collection of recent things crafted, worked on, or tried for fun.',
    alternates: { canonical: '/l' },
}

export const revalidate = 3600

export default async function Page() {
    const posts = await getAllArtPosts()
    const [featured, ...rest] = posts

    return (
        <main>
            <div className="mb-8">
                <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-dim hover:text-text-main mb-4">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path d="M15 17h-2v-2h-2v-2H9v-2h2V9h2V7h2v10Z" />
                    </svg>
                    dir-diare
                </Link>
                <h1 className="font-serif text-3xl text-text-main mb-1">Art</h1>
                <p className="text-sm text-text-muted">Things crafted, worked on, or tried for fun.</p>
            </div>

            <div className="flex flex-col gap-6">
                {posts.length > 0 ? (
                    posts.map((post) => {
                        const formattedDate = formatDate(post.publishedAt, false, 'long')

                        return (
                            <Link
                                key={post._id}
                                href={`/l/${post.slug}`}
                                className="group relative overflow-hidden block border border-line bg-bg-card p-4"
                            >
                                <div className="relative w-full aspect-video mb-3 overflow-hidden bg-bg">
                                    {post.image ? (
                                        <Image src={post.image} alt={post.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
                                    ) : (
                                        <div className="w-full h-full bg-bg-hover"></div>
                                    )}
                                </div>
                                <div className="flex items-center justify-between mb-2 text-xs text-text-dim">
                                    <div className="font-serif text-sm text-text-main">
                                        {post.author}
                                    </div>
                                    <div className="text-text-muted">
                                        {formattedDate}
                                    </div>
                                </div>
                                <div className="p-3">
                                    <div>
                                        <h2 className="font-serif text-xl text-text-bright">{post.title}</h2>
                                        {post.summary && (
                                            <p className="text-sm text-text-mid mt-1">{post.summary}</p>
                                        )}
                                    </div>
                                    <div className="mt-3">
                                        <span className="inline-block border border-accent px-4 py-1.5 text-xs uppercase tracking-widest text-accent">Learn more</span>
                                    </div>
                                </div>
                            </Link>
                        )
                    })
                ) : (
                    <p className="text-text-muted text-sm">No art posts yet.</p>
                )}
            </div>

            <Footer />
        </main>
    )
}
