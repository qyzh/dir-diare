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
    const total = posts.length
    const lastUpdated = recent[0]?.publishedAt
        ? formatDate(recent[0].publishedAt)
        : null

    return (
        <main className="min-h-screen">
            {/* Hero — simple, items at bottom, tighter to journal */}
            <section
                id="about"
                className="relative flex flex-col justify-end min-h-[42vh] sm:min-h-[46vh] md:min-h-[50vh] pt-8 sm:pt-10 pb-3 sm:pb-4 overflow-hidden"
            >
                {/* Simple field — noise + one wash + faint grid */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -z-10 -mx-8 overflow-hidden select-none"
                >
                    <div className="absolute inset-0 bg-bg" />
                    <div
                        className="absolute inset-0 opacity-[0.03]"
                        style={{
                            backgroundImage: 'url(/images/bg-noise.png)',
                            backgroundSize: '280px',
                        }}
                    />
                    <div className="absolute -top-20 -left-12 h-[380px] w-[520px] rounded-full opacity-[0.055] blur-3xl [background:radial-gradient(ellipse_at_center,rgba(196,170,126,0.2),transparent_70%)]" />
                    <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(to_right,#3f3f3f_1px,transparent_1px),linear-gradient(to_bottom,#3f3f3f_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_88%_70%_at_30%_10%,black_58%,transparent_93%)]" />
                    <div className="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-bg via-bg/70 to-transparent" />
                </div>

                {/* Flying icons — more, a bit more visible, duplicates ok */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[2%] top-[10%] block opacity-[0.13] sm:opacity-[0.15] animate-[hero-bob-slow_3.6s_ease-in-out_infinite]"
                >
                    <Image
                        src="/images/dirpen.png"
                        alt=""
                        width={18}
                        height={18}
                        className="h-6 w-6 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[32%] top-[12%] block opacity-[0.11] sm:opacity-[0.13] animate-[hero-bob_3s_ease-in-out_infinite] [animation-delay:600ms]"
                >
                    <Image
                        src="/images/dirscroll.png"
                        alt=""
                        width={16}
                        height={16}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute left-[4%] top-[18%] block opacity-[0.10] sm:opacity-[0.12] animate-[hero-bob-slow_4s_ease-in-out_infinite] [animation-delay:900ms]"
                >
                    <Image
                        src="/images/dirhat.png"
                        alt=""
                        width={20}
                        height={20}
                        className="h-6 w-6 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute left-[28%] top-[8%] block opacity-[0.09] sm:opacity-[0.11] animate-[hero-bob_3.2s_ease-in-out_infinite] [animation-delay:300ms]"
                >
                    <Image
                        src="/images/dirrose.png"
                        alt=""
                        width={18}
                        height={18}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[14%] bottom-[36%] block opacity-[0.10] sm:opacity-[0.12] animate-[hero-bob-slow_3.8s_ease-in-out_infinite] [animation-delay:1.2s]"
                >
                    <Image
                        src="/images/dirball.png"
                        alt=""
                        width={16}
                        height={16}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute left-[42%] bottom-[28%] block opacity-[0.09] sm:opacity-[0.10] animate-[hero-bob_3.4s_ease-in-out_infinite] [animation-delay:1.5s]"
                >
                    <Image
                        src="/images/dirhelm.png"
                        alt=""
                        width={18}
                        height={18}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                {/* duplicates — more density */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute left-[18%] top-[32%] block opacity-[0.09] sm:opacity-[0.11] animate-[hero-bob_3s_ease-in-out_infinite] [animation-delay:1s]"
                >
                    <Image
                        src="/images/dirpen.png"
                        alt=""
                        width={16}
                        height={16}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[48%] top-[6%] block opacity-[0.08] sm:opacity-[0.09] animate-[hero-bob-slow_3.8s_ease-in-out_infinite] [animation-delay:1.8s]"
                >
                    <Image
                        src="/images/dirhat.png"
                        alt=""
                        width={16}
                        height={16}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[8%] top-[42%] block opacity-[0.09] sm:opacity-[0.10] animate-[hero-bob_3.4s_ease-in-out_infinite] [animation-delay:2.1s]"
                >
                    <Image
                        src="/images/dircrystal.png"
                        alt=""
                        width={14}
                        height={14}
                        className="h-4 w-4 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <div
                    aria-hidden
                    className="pointer-events-none absolute left-[8%] bottom-[42%] block opacity-[0.09] sm:opacity-[0.10] animate-[hero-bob-slow_4.2s_ease-in-out_infinite] [animation-delay:400ms]"
                >
                    <Image
                        src="/images/dirscroll.png"
                        alt=""
                        width={14}
                        height={14}
                        className="h-4 w-4 object-contain [image-rendering:pixelated]"
                    />
                </div>
                <TStagger delay={80}>
                    {/* Title — glowing crystal (liked before) */}
                    <TStaggerLine index={2} className="block">
                        <div className="flex items-start gap-3 sm:gap-4">
                            <h1 className="font-serif text-[2.85rem] sm:text-6xl md:text-[4.6rem] lg:text-[5rem] leading-[0.88] tracking-tight text-text-bright">
                                dir<span className="text-accent">—</span>diare
                            </h1>
                            <span className="relative inline-flex shrink-0 mt-1.5 sm:mt-2">
                                <span
                                    aria-hidden
                                    className="pointer-events-none absolute inset-0 -z-10 scale-[2.1] rounded-full bg-accent/15 blur-xl animate-[hero-glow_2.6s_ease-in-out_infinite]"
                                />
                                <span
                                    aria-hidden
                                    className="pointer-events-none absolute inset-0 -z-10 scale-[1.5] rounded-full bg-accent/20 blur-md animate-[hero-glow_2.6s_ease-in-out_infinite] [animation-delay:300ms]"
                                />
                                <Image
                                    src="/images/dircrystal.png"
                                    alt=""
                                    width={28}
                                    height={33}
                                    className="h-8 w-8 sm:h-9 sm:w-9 object-contain [image-rendering:pixelated] animate-[hero-bob_2.4s_ease-in-out_infinite] drop-shadow-[0_2px_10px_rgba(196,170,126,0.35)]"
                                    aria-hidden
                                    priority
                                />
                            </span>
                        </div>
                    </TStaggerLine>

                    {/* Tagline — simple */}
                    <TStaggerLine index={3} className="block">
                        <p className="mt-3 sm:mt-4 max-w-[38ch] font-body text-[13px] sm:text-sm leading-relaxed text-text-mid">
                            This is a personal space — part journal, part
                            notebook, part archive. Written slowly, published
                            irregularly. Notes on building things, reading
                            things, and the slow accumulation of days.
                            <Link
                                href="/about"
                                aria-label="About dir-diare"
                                className="inline-flex align-baseline ml-1.5 translate-y-[1px] text-text-dim hover:text-accent transition-colors"
                            >
                                <HugeiconsIcon
                                    icon={ArrowUpRight01Icon}
                                    size={16}
                                    className="shrink-0"
                                />
                            </Link>
                        </p>
                    </TStaggerLine>

                    {/* Actions — simple */}
                    <TStaggerLine index={4} className="block">
                        <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2">
                            <Link
                                href="/w"
                                className="inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-[2px] border border-accent/30 bg-bg-card text-accent font-body text-[12px] tracking-wide hover:bg-bg-hover transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
                            >
                                <span aria-hidden className="text-accent/60">
                                    [
                                </span>
                                browse journal
                                <span aria-hidden className="text-accent/60">
                                    ]
                                </span>
                                <span
                                    aria-hidden
                                    className="ml-0.5 text-accent/40"
                                >
                                    →
                                </span>
                            </Link>
                            <Link
                                href="/about"
                                className="inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-[2px] border border-line bg-transparent text-text-mid font-body text-[12px] tracking-wide hover:text-text-bright hover:bg-bg-card hover:border-line transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
                            >
                                <span
                                    aria-hidden
                                    className="text-text-muted/60"
                                >
                                    [
                                </span>
                                about
                                <span
                                    aria-hidden
                                    className="text-text-muted/60"
                                >
                                    ]
                                </span>
                            </Link>
                        </div>
                    </TStaggerLine>

                    {/* Rule — tight to journal since hero is justify-end */}
                    <TStaggerLine index={5} className="block">
                        <div className="mt-6 sm:mt-7 flex items-center gap-3">
                            <span
                                aria-hidden
                                className="h-px flex-1 bg-line/60"
                            />
                            <span className="inline-flex items-center gap-1.5 font-body text-[10px] tracking-[0.16em] uppercase text-text-muted shrink-0">
                                <Image
                                    src="/images/dirpen.png"
                                    alt=""
                                    width={14}
                                    height={14}
                                    className="h-3.5 w-3.5 object-contain opacity-60 [image-rendering:pixelated]"
                                    aria-hidden
                                />
                                recent entries
                            </span>
                            <span
                                aria-hidden
                                className="h-px flex-1 bg-line/60"
                            />
                        </div>
                    </TStaggerLine>
                </TStagger>
            </section>
            {/* Journal — continues cascade after hero (5 lines * 40ms + 80) */}
            <section id="journal">
                <TStagger delay={280}>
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
