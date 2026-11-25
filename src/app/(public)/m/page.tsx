import type { Metadata } from 'next'
import { getAllSongs } from '@/lib/server/content/songs'
import { groupSongsByDate } from '@/lib/shared/song-group'
import { formatDate } from '@/lib/shared/utils'
import Footer from '@/components/shell/footer'
import SongsJsonLd from '@/components/article/songs-json-ld'
import { SongWaveform } from '@/components/article/song-waveform'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import ShareStoryButton from '@/components/share/share-story'
import { buildPageMetadata } from '@/lib/shared/seo'

const SONGS_DESCRIPTION = 'Songs that hit me different.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Favourite Songs',
    description: SONGS_DESCRIPTION,
    path: '/m',
    ogSummary: SONGS_DESCRIPTION,
})

export const revalidate = 3600

const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`

export default async function Page() {
    const songs = await getAllSongs()
    const groups = groupSongsByDate(songs)
    const total = songs.length

    return (
        <>
            <SongsJsonLd songs={songs} />
            <main>
                <PageHeader
                    title="Songs"
                    sprite={{
                        src: '/images/dirhorn.png',
                        width: 41,
                        height: 29,
                    }}
                    description="Songs that hit me different, whenever they did."
                    note={
                        groups[0]
                            ? `the latest on ${formatDate(groups[0].date)}`
                            : null
                    }
                    command="ls ~/m"
                    count={
                        total > 0
                            ? `${plural(total, 'track', 'tracks')}, ${plural(groups.length, 'day', 'days')}`
                            : null
                    }
                />

                {/* Continues the header's cascade (3 lines → 200ms). */}
                <TStagger delay={200}>
                    <TStaggerLine index={1} className="block">
                        {groups.map((g) => (
                            <section
                                key={g.date}
                                id={g.date}
                                aria-label={formatDate(g.date, 'long')}
                                className="mt-8 scroll-mt-24"
                            >
                                {/* Each day reads as a folder in the listing. */}
                                <div className="mb-1 flex items-baseline justify-between gap-4 text-[13px] text-text-dim">
                                    <h2 className="m-0 font-body text-[13px] font-normal text-text-mid">
                                        <time dateTime={g.date}>{g.date}/</time>
                                    </h2>
                                    <span>
                                        {plural(
                                            g.songs.length,
                                            'track',
                                            'tracks'
                                        )}
                                    </span>
                                </div>
                                {g.songs.map((song) => (
                                    <article
                                        id={song._id}
                                        key={song._id}
                                        className="journal-row song-row group -mx-3 flex scroll-mt-24 gap-3.5 rounded-[3px] px-3 py-3.5 sm:-mx-4 sm:gap-[18px] sm:px-4"
                                    >
                                        <span
                                            aria-hidden
                                            className="journal-row-dither"
                                        />
                                        <SongWaveform
                                            title={song.title}
                                            singer={song.singer}
                                            cover={song.cover}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start gap-3">
                                                <h3 className="min-w-0 flex-1 pt-1 font-serif text-lg leading-[1.3]">
                                                    <span className="text-text-main transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-within:text-accent">
                                                        {song.title}
                                                    </span>{' '}
                                                    <span className="ml-1 font-body text-xs text-text-dim">
                                                        {song.singer}
                                                    </span>
                                                </h3>
                                                <div className="-mt-3 -mr-1.5 shrink-0">
                                                    <ShareStoryButton
                                                        quiet
                                                        kind="song"
                                                        id={song._id}
                                                        title={song.title}
                                                        singer={song.singer}
                                                        lyric={song.lyric}
                                                    />
                                                </div>
                                            </div>
                                            {song.lyric && (
                                                <p className="mt-1 max-w-[56ch] text-[13px] leading-[1.7] break-words whitespace-pre-wrap text-text-dim italic">
                                                    &ldquo;{song.lyric}&rdquo;
                                                </p>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </section>
                        ))}
                        {groups.length === 0 && (
                            <p className="mt-8 text-sm text-text-muted">
                                No songs yet.
                            </p>
                        )}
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
