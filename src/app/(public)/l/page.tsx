import Link from 'next/link'
import { getAllArtPosts } from '@/lib/artpost'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { formatDate } from '@/lib/utils'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'Projects',
    description: 'Labs of things, experiments, and other creative works but random.',
    alternates: { canonical: '/l' },
}

export const revalidate = 3600

export default async function Page() {
    const posts = await getAllArtPosts()
    const [featured, ...rest] = posts

    return (
        <main>
            <div className="mb-8">
                <h1 className="font-serif text-3xl text-text-main mb-1">Project</h1>
                <p className="text-sm text-text-muted">
                  Labs of things, experiments, and other creative works but random.
                </p>
            </div>
            <div className="flex flex-col gap-6">
                {posts.length > 0 ? (
                    posts.map((post) => {
                        const formattedDate = formatDate(post.publishedAt, false, 'long')

                        return (
                            <Link
                                key={post._id}
                                href={`/l/${post.slug}`}
                                className="group relative overflow-hidden block border border-line bg-bg-card "
                            >
                                <div className="relative w-full aspect-video mb-3 overflow-hidden bg-bg">
                                    {post.image ? (
                                        <Image src={post.image} alt={post.title} fill className="object-cover grayscale-100 group-hover:grayscale-0 transition-all duration-300" sizes="(max-width: 768px) 100vw, 50vw" />
                                    ) : (
                                        <div className="w-full h-full bg-bg-hover"></div>
                                    )}
                                </div>
                                <div className="flex items-center justify-between mb-2 px-4 text-xs text-text-muted">
                                    <div className="font-serif text-sm text-text-main">
                                        {post.author}
                                    </div>
                                    <div className="text-text-muted">
                                        {formattedDate}
                                    </div>
                                </div>
                                <div className="px-4 pb-8">
                                    <div>
                                        <h2 className="font-serif text-xl text-text-muted group-hover:text-accent transition-colors duration-200">{post.title}</h2>
                                        {post.summary && (
                                            <p className="text-sm text-text-muted mt-1">{post.summary}</p>
                                        )}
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
