import Link from 'next/link'
import { getAllArtPosts } from '@/lib/artpost'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { formatDate } from '@/lib/utils'
import Image from 'next/image'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { TTilt } from '@/components/t-tilt'

export const metadata: Metadata = {
    title: 'Projects',
    description:
        'Labs of things, experiments, and other creative works but random.',
    alternates: { canonical: '/l' },
}

export const revalidate = 3600

export default async function Page() {
    const posts = await getAllArtPosts()
    const [featured, ...rest] = posts

    return (
        <main>
            <div className="mb-8">
                <TStagger delay={80}>
                    <TStaggerLine
                        index={1}
                        className="font-serif text-3xl text-text-main mb-1"
                    >
                        <span className="inline-flex items-center gap-3">
                            <span>Project</span>
                            <Image
                                src="/images/dirhammer.png"
                                alt=""
                                width={27}
                                height={39}
                                className="h-10 w-10 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                                aria-hidden
                            />
                        </span>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-text-muted font-normal"
                    >
                        Labs of things, experiments, and other creative works
                        but random.
                    </TStaggerLine>
                </TStagger>
            </div>
            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    <div className="flex flex-col gap-6">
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
                            <p className="text-text-muted text-sm">
                                No art posts yet.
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
