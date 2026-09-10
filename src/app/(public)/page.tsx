import Link from 'next/link'
import { getAllPublishedPosts } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import Footer from '@/components/footer'
import type { Metadata } from 'next'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUpRight01Icon, Calendar01Icon } from '@hugeicons/core-free-icons'
import { SITE_URL } from '@/lib/constants'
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
                        className="font-serif text-3xl text-text-main mb-1"
                    >
                        <div className="inline-flex items-center gap-3">
                            <span>Dir-diare</span>
                            <Image
                                src="/images/dircrystal.png"
                                alt=""
                                width={28}
                                height={33}
                                className="h-9 w-9 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                                aria-hidden
                            />
                        </div>
                        <div className="text-sm text-text-muted font-normal">
                            This is a personal space — part journal, part
                            notebook, part archive. Written slowly, published
                            irregularly
                            <Link href="/about">
                                <HugeiconsIcon
                                    icon={ArrowUpRight01Icon}
                                    size={16}
                                    className="inline-block text-neutral-200 hover:text-accent pl-0.5 pb-1"
                                />
                            </Link>
                        </div>
                    </TStaggerLine>
                </TStagger>
            </section>
            {/* Journal — continues cascade after about (1 line * 40ms) */}
            <section id="journal">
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
                                                <HugeiconsIcon
                                                    icon={Calendar01Icon}
                                                    size={14}
                                                    className="-translate-y-[0.5px]"
                                                />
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
