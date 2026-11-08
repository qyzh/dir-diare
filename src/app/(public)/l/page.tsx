import Link from 'next/link'
import { getAllArtPosts } from '@/lib/server/content/art-posts'
import type { Metadata } from 'next'
import Footer from '@/components/shell/footer'
import { formatDate } from '@/lib/shared/utils'
import Image from 'next/image'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { TTilt } from '@/components/motion/t-tilt'
import { PageHeader } from '@/components/shell/page-header'

export const metadata: Metadata = {
    title: 'Projects',
    description:
        'Labs of things, experiments, and other creative works but random.',
    alternates: { canonical: '/l' },
}

export const revalidate = 3600

export default async function Page() {
    const posts = await getAllArtPosts()

    return (
        <main>
            <PageHeader
                title="Projects"
                sprite={{ src: '/images/dirhammer.png', width: 27, height: 39 }}
                description="Labs of things, experiments, and other creative works but random."
                note={
                    posts[0]
                        ? `the latest on ${formatDate(posts[0].publishedAt)}`
                        : null
                }
                command="ls ~/l"
                count={
                    posts.length > 0
                        ? `${posts.length} ${posts.length === 1 ? 'project' : 'projects'}`
                        : null
                }
            />

            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    <div className="mt-6 flex flex-col gap-6">
                        {posts.length > 0 ? (
                            posts.map((post) => {
                                const formattedDate = formatDate(
                                    post.publishedAt,
                                    'long'
                                )

                                return (
                                    <TTilt key={post._id} className="block">
                                        <Link
                                            href={`/l/${post.slug}`}
                                            className="group relative block overflow-hidden border border-line bg-bg-card"
                                        >
                                            <div className="relative mb-3 aspect-video w-full overflow-hidden bg-bg">
                                                {post.image ? (
                                                    <Image
                                                        src={post.image}
                                                        alt={post.title}
                                                        fill
                                                        className="object-cover grayscale transition-[filter,transform] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:grayscale-0"
                                                        sizes="(max-width: 768px) 100vw, 50vw"
                                                    />
                                                ) : (
                                                    <div className="h-full w-full bg-bg-hover" />
                                                )}
                                            </div>
                                            <div className="mb-2 flex items-center justify-between px-4 text-xs text-text-muted">
                                                <div className="font-serif text-sm text-text-main">
                                                    {post.author}
                                                </div>
                                                <div className="text-text-muted">
                                                    {formattedDate}
                                                </div>
                                            </div>
                                            <div className="px-4 pb-8">
                                                <div>
                                                    <h2 className="font-serif text-xl text-text-muted transition-colors duration-[var(--duration-quick)] ease-[var(--ease-smooth-out)] group-hover:text-accent">
                                                        {post.title}
                                                    </h2>
                                                    {post.summary && (
                                                        <p className="text-sm text-text-muted mt-1">
                                                            {post.summary}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    </TTilt>
                                )
                            })
                        ) : (
                            <p className="text-sm text-text-muted">
                                No projects yet.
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
