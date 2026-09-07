import Link from 'next/link'
import { getAllPublishedPosts } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import Footer from '@/components/footer'
import type { Metadata } from 'next'
import { ExternalLink } from 'pixelarticons/react'
import { SITE_URL } from '@/lib/constants'
import { Calendar } from 'pixelarticons/react'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import Image from 'next/image'

export const metadata: Metadata = {
    title: { absolute: 'Dir-diare' },
    description:
        'A personal journal. Notes on building things, reading things, and the slow accumulation of days.',
    alternates: { canonical: '/' },
    openGraph: {
        title: 'Dir-diare',
        description:
            'A personal journal. Notes on building things, reading things, and the slow accumulation of days.',
        url: SITE_URL,
        type: 'website',
    },
}

export default async function Page() {
    const posts = await getAllPublishedPosts()
    const recent = posts.slice(0, 5)

    return (
        <main>
            {/* About — synced with shell (shell owns 0/40ms → page starts at 80ms) */}
            <section id="about">
                <TStagger delay={80}>
                    <TStaggerLine
                        index={1}
                        className="text-sm text-neutral-500"
                    >
                        <span>
                            This is a personal space — part journal, part
                            notebook, part archive. Written slowly, published
                            irregularly
                            <Link href="/about">
                                <ExternalLink className="inline-block text-neutral-200 hover:text-accent pl-0.5 pb-1 size-4" />
                            </Link>
                        </span>
                    </TStaggerLine>
                </TStagger>
            </section>
            {/* Journal — continues cascade after about (1 line * 40ms) */}
            <section id="journal">
                <TStagger delay={120} className="py-6">
                    <TStaggerLine
                        index={1}
                        className="text-xl flex items-center gap-2.5"
                    >
                        <Image
                            src="/images/dirpen.png"
                            alt=""
                            width={32}
                            height={34}
                            className="h-6 w-6 object-contain shrink-0 -translate-y-px"
                            aria-hidden
                        />
                        <span>Journal</span>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-neutral-500 font-normal"
                    >
                        Recent entries
                    </TStaggerLine>
                </TStagger>
                <TStagger delay={200}>
                    <TStaggerLine index={1} className="block">
                        {recent.length > 0 ? (
                            <div>
                                {recent.map((post) => (
                                    <Link
                                        key={post._id}
                                        href={`/w/${post.slug}`}
                                        className="group py-4 block"
                                    >
                                        <span className="flex items-center justify-between gap-4 text-xs">
                                            <span className="flex items-center gap-1.5 leading-none tracking-[0.1em] text-neutral-500">
                                                <Calendar className="w-3.5 h-3.5 -translate-y-[0.5px]" />
                                                <span>
                                                    {formatDate(
                                                        post.publishedAt
                                                    )}
                                                </span>
                                            </span>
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
                            </div>
                        ) : (
                            <p className="text-text-muted text-sm">
                                No entries yet.
                            </p>
                        )}
                    </TStaggerLine>
                </TStagger>
            </section>
            <Footer />
        </main>
    )
}
