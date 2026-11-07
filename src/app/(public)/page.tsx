import Link from 'next/link'
import Image from 'next/image'
import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { formatDate } from '@/lib/shared/utils'
import { SITE_URL } from '@/lib/shared/constants'
import Footer from '@/components/shell/footer'
import { GridField } from '@/components/scenes/grid-field'
import { JournalPostRow } from '@/components/article/journal-post-row'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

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

/**
 * Pixel objects scattered around the crystal's light. Those near the lamp
 * are lit (more opaque); those out in the dark barely show.
 */
const SPRITES: {
    src: string
    x: string
    /** Pixels from the top of the hero, inside the lamp's space. */
    y: number
    size: number
    lit: number
    bob: string
    delay: string
}[] = [
    {
        src: 'dirpen',
        x: '95%',
        y: 34,
        size: 24,
        lit: 0.85,
        bob: '3.6s',
        delay: '0ms',
    },
    {
        src: 'dirhat',
        x: '70%',
        y: 150,
        size: 22,
        lit: 0.9,
        bob: '4s',
        delay: '900ms',
    },
    {
        src: 'dirball',
        x: '99%',
        y: 196,
        size: 20,
        lit: 0.8,
        bob: '3.8s',
        delay: '1.2s',
    },
    {
        src: 'dirscroll',
        x: '62%',
        y: 44,
        size: 20,
        lit: 0.55,
        bob: '3s',
        delay: '600ms',
    },
    {
        src: 'dirhelm',
        x: '42%',
        y: 84,
        size: 20,
        lit: 0.3,
        bob: '3.4s',
        delay: '1.5s',
    },
    {
        src: 'dirrose',
        x: '24%',
        y: 30,
        size: 20,
        lit: 0.14,
        bob: '3.2s',
        delay: '300ms',
    },
    {
        src: 'dirhat',
        x: '4%',
        y: 96,
        size: 18,
        lit: 0.08,
        bob: '3.8s',
        delay: '1.8s',
    },
    {
        src: 'dirscroll',
        x: '14%',
        y: 176,
        size: 16,
        lit: 0.07,
        bob: '4.2s',
        delay: '400ms',
    },
]

export default async function Page() {
    const posts = await getAllPublishedPosts()
    const recent = posts.slice(0, 5)
    const total = posts.length
    const latest = recent[0]?.publishedAt
        ? formatDate(recent[0].publishedAt)
        : null

    return (
        <main className="min-h-screen">
            <section id="about" className="home-hero relative isolate pb-10">
                {/* Graph paper spans the whole viewport; the text keeps the column.
                    It reaches up through the layout's top padding (p-8) so it
                    meets the header with no gap. */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-8 bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden select-none"
                >
                    <GridField />
                </div>
                {/* The lamp's exact center, which the grid measures. */}
                <span
                    aria-hidden
                    data-grid-lamp
                    className="pointer-events-none absolute"
                    style={{ left: 'var(--light-x)', top: 'var(--light-y)' }}
                />

                {SPRITES.map((s, i) => (
                    <Image
                        key={i}
                        aria-hidden
                        alt=""
                        src={`/images/${s.src}.png`}
                        width={s.size}
                        height={s.size}
                        className="hero-sprite pointer-events-none absolute object-contain select-none"
                        style={
                            {
                                left: s.x,
                                top: s.y,
                                width: s.size,
                                height: s.size,
                                opacity: s.lit,
                                '--bob': s.bob,
                                '--bob-delay': s.delay,
                            } as CSSProperties
                        }
                    />
                ))}

                {/* The crystal is the lamp: it sits at the grid's light. */}
                <Image
                    src="/images/dircrystal.png"
                    alt=""
                    aria-hidden
                    width={28}
                    height={33}
                    priority
                    className="hero-sprite pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_0_14px_color-mix(in_srgb,var(--color-accent)_55%,transparent)] md:h-12 md:w-12"
                    style={
                        {
                            left: 'var(--light-x)',
                            top: 'var(--light-y)',
                            '--bob': '2.4s',
                        } as CSSProperties
                    }
                />

                <TStagger delay={80}>
                    <TStaggerLine index={2} className="block">
                        <h1 className="font-serif text-[3.6rem] leading-[0.86] tracking-tight text-text-bright sm:text-[5rem] md:text-[6.5rem]">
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
                                className="ml-1.5 inline-flex translate-y-[1px] align-baseline text-text-dim transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
                            >
                                <HugeiconsIcon
                                    icon={ArrowUpRight01Icon}
                                    size={16}
                                    className="shrink-0"
                                />
                            </Link>
                        </p>
                        {total > 0 ? (
                            <p
                                className="mt-4 -rotate-2 text-[1.45rem] leading-[1.05] text-balance text-accent/85 sm:text-[1.65rem]"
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
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-accent/40 bg-bg-accent/25 px-3 font-body text-[13px] tracking-wide text-accent transition-colors hover:bg-bg-accent/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
                            >
                                <span aria-hidden className="text-accent/60">
                                    [
                                </span>
                                read the journal
                                <span aria-hidden className="text-accent/60">
                                    ]
                                </span>
                            </Link>
                            <Link
                                href="/about"
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-line px-3 font-body text-[13px] tracking-wide text-text-mid transition-colors hover:bg-bg-card hover:text-text-bright focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
                            >
                                <span aria-hidden className="text-text-muted">
                                    [
                                </span>
                                about
                                <span aria-hidden className="text-text-muted">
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
                                    className="shrink-0 text-text-dim transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
                                >
                                    all {total} entries
                                </Link>
                            ) : null}
                        </div>
                    </TStaggerLine>
                    <TStaggerLine index={2} className="block">
                        {recent.length > 0 ? (
                            <div className="mt-2">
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
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
