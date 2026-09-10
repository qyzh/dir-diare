import Link from 'next/link'
import { getAllPublishedPosts } from '@/lib/posts'
import { getAllTags } from '@/lib/tags'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { HugeiconsIcon } from '@hugeicons/react'
import { Calendar01Icon } from '@hugeicons/core-free-icons'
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
                            <Link
                                key={post._id}
                                href={`/w/${post.slug}`}
                                className="group py-4 block"
                            >
                                <span className="flex items-center justify-between gap-4 text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]">
                                    <span className="flex items-center gap-1.5 leading-none tracking-[0.1em] text-neutral-500 group-hover:text-accent">
                                        <HugeiconsIcon
                                            icon={Calendar01Icon}
                                            size={14}
                                            className="-translate-y-[0.5px]"
                                        />
                                        <span>
                                            {formatDate(post.publishedAt)}
                                        </span>
                                    </span>
                                    {post.tags && post.tags.length > 0 && (
                                        <CardTagLinks
                                            tags={post.tags}
                                            tagData={tagData}
                                        />
                                    )}
                                </span>
                                <h2 className="text-2xl text-neutral-400 group-hover:text-accent">
                                    {post.title}
                                </h2>
                                {post.summary && (
                                    <p className="text-sm text-neutral-500">
                                        {post.summary}
                                    </p>
                                )}
                            </Link>
                        ))}
                        {posts.length === 0 && (
                            <p className="text-text-muted text-sm p-7 bg-bg">
                                No entries yet.
                            </p>
                        )}
                    </div>
                </TStaggerLine>
            </TStagger>

            <Footer />
        </main>
    )
}
