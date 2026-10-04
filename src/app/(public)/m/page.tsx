import { getAllSongs } from '@/lib/song'
import { groupSongsByDate } from '@/lib/song-group'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import SongsJsonLd from '@/components/songs-json-ld'
import Image from 'next/image'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { TTilt } from '@/components/t-tilt'
import ShareStoryButton from '@/components/share-story'
import { HugeiconsIcon } from '@hugeicons/react'
import { Calendar01Icon, MusicNote01Icon } from '@hugeicons/core-free-icons'

export const metadata: Metadata = {
    title: 'Favourite Songs',
    description: 'Songs that hit me different.',
    alternates: { canonical: '/m' },
}

export const revalidate = 3600

function SongCover({ cover, title }: { cover?: string; title: string }) {
    if (cover) {
        return (
            <TTilt className="h-[76px] w-[76px] sm:h-20 sm:w-20 shrink-0">
                <div className="h-full w-full border border-line bg-bg-card p-1 transition-[border-color] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:border-text-mid">
                    <Image
                        src={cover}
                        alt={`${title} cover`}
                        width={80}
                        height={80}
                        className="h-full w-full object-cover block"
                    />
                </div>
            </TTilt>
        )
    }
    return (
        <div className="h-[76px] w-[76px] sm:h-20 sm:w-20 shrink-0 border border-dashed border-line bg-bg-card flex items-center justify-center text-text-muted group-hover:border-text-mid transition-colors duration-[var(--duration-fast)]">
            <HugeiconsIcon
                icon={MusicNote01Icon}
                size={20}
                className="opacity-60"
            />
        </div>
    )
}

export default async function Page() {
    const songs = await getAllSongs()
    const groups = groupSongsByDate(songs)
    const total = songs.length

    return (
        <>
            <SongsJsonLd songs={songs} />
            <main>
                {/* Header — synced with shell (shell owns 0/40ms → page starts at 80ms) */}
                <div className="mb-8">
                    <TStagger delay={80}>
                        <TStaggerLine
                            index={1}
                            className="font-serif text-3xl text-text-main mb-1"
                        >
                            <span className="inline-flex items-center gap-3">
                                <span>Songs</span>
                                <Image
                                    src="/images/dirhorn.png"
                                    alt=""
                                    width={41}
                                    height={29}
                                    className="h-10 w-10 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                                    aria-hidden
                                />
                            </span>
                        </TStaggerLine>
                        <TStaggerLine
                            index={2}
                            className="text-sm text-text-muted font-normal leading-relaxed"
                        >
                            Songs that hit me different, whenever they did.
                        </TStaggerLine>
                        {total > 0 && (
                            <TStaggerLine
                                index={3}
                                className="text-xs font-mono tracking-[0.08em] text-text-dim mt-2 block"
                            >
                                {total} {total === 1 ? 'track' : 'tracks'} ·{' '}
                                {groups.length}{' '}
                                {groups.length === 1 ? 'moment' : 'moments'}
                            </TStaggerLine>
                        )}
                    </TStagger>
                </div>

                {/* Timeline — continues cascade (header 3 lines → 200ms) */}
                <TStagger delay={200}>
                    <TStaggerLine index={1} className="block">
                        <div>
                            {groups.map((g) => (
                                <section
                                    key={g.date}
                                    id={g.date}
                                    className="scroll-mt-24 border-b border-dashed border-line pb-7 mb-7 last:border-0 last:mb-0 last:pb-0"
                                >
                                    <div className="flex flex-col md:flex-row md:gap-6">
                                        {/* Date column — mono, muted, sticky on desktop */}
                                        <div className="md:w-[132px] shrink-0 md:sticky md:top-24 self-start mb-3 md:mb-0">
                                            <div className="flex items-center gap-2.5 md:flex-col md:items-start md:gap-1.5">
                                                <time className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.08em] text-text-dim">
                                                    <HugeiconsIcon
                                                        icon={Calendar01Icon}
                                                        size={14}
                                                        className="opacity-70 -translate-y-px"
                                                    />
                                                    {g.display}
                                                </time>
                                                <span
                                                    className="hidden md:block h-px w-7 border-t border-dashed border-line"
                                                    aria-hidden
                                                />
                                                <span className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wide text-text-muted">
                                                    <span className="hidden sm:inline md:hidden h-px w-6 border-t border-dashed border-line/60" />
                                                    {g.songs.length}{' '}
                                                    {g.songs.length === 1
                                                        ? 'track'
                                                        : 'tracks'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Songs column — editorial list */}
                                        <div className="flex-1 min-w-0">
                                            <div className="divide-y divide-dashed divide-line/60">
                                                {g.songs.map((song) => (
                                                    <article
                                                        id={song._id}
                                                        key={song._id}
                                                        className="group scroll-mt-24 flex gap-3.5 sm:gap-4 py-3.5 first:pt-0 last:pb-0 -mx-2 px-2 hover:bg-bg-card transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]"
                                                    >
                                                        <SongCover
                                                            cover={song.cover}
                                                            title={song.title}
                                                        />
                                                        <div className="min-w-0 flex-1 flex flex-col justify-center py-0.5">
                                                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                                                <h3 className="font-serif text-[17px] leading-[1.3] text-text-main group-hover:text-accent transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]">
                                                                    {song.title}
                                                                </h3>
                                                                <span className="text-xs font-mono tracking-wide text-text-mid">
                                                                    —{' '}
                                                                    {
                                                                        song.singer
                                                                    }
                                                                </span>
                                                            </div>
                                                            {song.lyric && (
                                                                <p className="mt-1.5 text-[13px] leading-[1.7] text-neutral-400 group-hover:text-accent italic max-w-[58ch] whitespace-pre-wrap break-words">
                                                                    &ldquo;
                                                                    {song.lyric}
                                                                    &rdquo;
                                                                </p>
                                                            )}
                                                            <div className="mt-2.5 flex items-center gap-2">
                                                                <ShareStoryButton
                                                                    kind="song"
                                                                    id={
                                                                        song._id
                                                                    }
                                                                    title={
                                                                        song.title
                                                                    }
                                                                    singer={
                                                                        song.singer
                                                                    }
                                                                    lyric={
                                                                        song.lyric
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </article>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            ))}
                            {groups.length === 0 && (
                                <div className="border border-dashed border-line bg-bg-card/50 px-6 py-10 text-center">
                                    <HugeiconsIcon
                                        icon={MusicNote01Icon}
                                        size={24}
                                        className="mx-auto text-text-muted mb-3 opacity-60"
                                    />
                                    <p className="font-serif text-text-main text-sm">
                                        No songs yet.
                                    </p>
                                    <p className="text-xs font-mono text-text-muted mt-1">
                                        Tracks will appear here once added.
                                    </p>
                                </div>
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
        </>
    )
}
