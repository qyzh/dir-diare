import Link from 'next/link'
import type { Metadata } from 'next'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { formatDate } from '@/lib/shared/utils'
import {
    buildPageMetadata,
    DEFAULT_DESCRIPTION,
    SITE_NAME,
} from '@/lib/shared/seo'
import Footer from '@/components/shell/footer'
import { GalaxyField } from '@/components/scenes/galaxy-field'
import { JournalPostRow } from '@/components/article/journal-post-row'
import { WebsiteJsonLd } from '@/components/article/json-ld'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

export const metadata: Metadata = buildPageMetadata({
    absoluteTitle: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    path: '/',
    ogTitle: SITE_NAME,
})

export default async function Page() {
    const posts = await getAllPublishedPosts()
    const recent = posts.slice(0, 5)
    const total = posts.length
    const latest = recent[0]?.publishedAt
        ? formatDate(recent[0].publishedAt)
        : null

    return (
        <main className="min-h-screen">
            <WebsiteJsonLd />
            <section id="about" className="home-hero relative isolate pb-10">
                {/* Galaxy backdrop spans the full viewport; text keeps the column.
                    It reaches up through the layout's top padding
                    (--page-block) so it meets the header with no gap. */}
                <div
                    aria-hidden
                    className="home-hero-bg pointer-events-none absolute -top-(--page-block) bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden select-none"
                >
                    <GalaxyField />
                </div>

                <TStagger delay={80}>
                    <TStaggerLine index={2} className="block">
                        <h1 className="font-serif text-hero leading-[0.86] tracking-tight text-text-bright">
                            dir<span className="text-accent">—</span>diare
                        </h1>
                    </TStaggerLine>

                    <TStaggerLine index={3} className="block">
                        <p className="mt-5 max-w-[42ch] font-body text-sm leading-relaxed text-text-mid sm:text-[15px]">
                            This is a personal space — part journal, part
                            notebook, part archive. Written slowly, published
                            irregularly. Notes on building things, reading
                            things, and the slow accumulation of days.
                            <Link
                                href="/about"
                                aria-label="About dir-diare"
                                className="hit-area ml-1.5 inline-flex translate-y-[1px] align-baseline text-text-dim transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
                            >
                                <HugeiconsIcon
                                    icon={ArrowUpRight01Icon}
                                    size={16}
                                    className="size-(--icon-lg) shrink-0"
                                />
                            </Link>
                        </p>
                        {total > 0 ? (
                            <p
                                className="mt-4 -rotate-2 text-hand-sm leading-[1.05] text-balance text-accent/85 sm:text-hand"
                                style={{
                                    fontFamily:
                                        'var(--font-reenie-beanie), cursive',
                                }}
                            >
                                {total} {total === 1 ? 'entry' : 'entries'} so
                                far{latest ? `, the latest on ${latest}` : ''}
                            </p>
                        ) : null}
                    </TStaggerLine>

                    <TStaggerLine index={4} className="block">
                        <div className="mt-6 flex flex-wrap items-center gap-2">
                            <Link
                                href="/w"
                                className="hit-area inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-accent/40 bg-bg-accent/25 px-3 font-body text-[13px] tracking-wide text-accent transition-colors hover:bg-bg-accent/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
                            >
                                <span aria-hidden className="text-accent/60">
                                    [
                                </span>
                                read the journal
                                <span aria-hidden className="text-accent/60">
                                    ]
                                </span>
                            </Link>
                        </div>
                    </TStaggerLine>
                </TStagger>
            </section>

            <section id="journal" aria-labelledby="latest-entries">
                <TStagger delay={240}>
                    <TStaggerLine index={1} className="block">
                        <div className="flex items-baseline justify-between gap-4 border-b border-dashed border-line pb-2 font-body text-[13px]">
                            <h2 id="latest-entries" className="sr-only">
                                Latest entries
                            </h2>
                            <p aria-hidden className="text-text-dim">
                                <span className="text-accent">$</span> ls -t ~/w
                                | head -5
                            </p>
                            {total > recent.length ? (
                                <Link
                                    href="/w"
                                    className="hit-area shrink-0 text-text-dim transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
                                >
                                    all {total} entries
                                </Link>
                            ) : null}
                        </div>
                    </TStaggerLine>
                    <TStaggerLine index={2} className="block">
                        {recent.length > 0 ? (
                            <div className="post-list mt-2">
                                {recent.map((post) => (
                                    <JournalPostRow
                                        key={post._id}
                                        post={post}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-text-muted">
                                No entries yet. The first one is still being
                                written.
                            </p>
                        )}
                    </TStaggerLine>
                </TStagger>
            </section>

            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer posts={posts} />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
