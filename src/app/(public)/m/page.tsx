import { getAllSongs } from '@/lib/song'
import { groupSongsByDate } from '@/lib/song-group'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import SongsJsonLd from '@/components/songs-json-ld'
import Image from 'next/image'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { TTilt } from '@/components/t-tilt'

export const metadata: Metadata = {
    title: 'Favourite Songs',
    description: 'Songs that hit me different.',
    alternates: { canonical: '/m' },
}

export const revalidate = 3600

export default async function Page() {
    const songs = await getAllSongs()
    const groups = groupSongsByDate(songs)

    return (
        <>
            <SongsJsonLd songs={songs} />
            <main>
                <div className="mb-8">
                    <TStagger>
                        <TStaggerLine
                            index={1}
                            className="font-serif text-3xl text-text-main mb-1"
                        >
                            Songs
                        </TStaggerLine>
                        <TStaggerLine
                            index={2}
                            className="text-sm text-text-muted font-normal"
                        >
                            Songs that hit me different, whenever they did.
                        </TStaggerLine>
                    </TStagger>
                </div>
                <div>
                    {groups.map((g) => (
                        <section
                            key={g.date}
                            id={g.date}
                            className="scroll-mt-24 border-b border-dashed border-neutral-700 pb-6 mb-8"
                        >
                            <time className="text-sm font-mono text-neutral-500">
                                {g.date}
                            </time>
                            <div className="mt-3 flex flex-col gap-4">
                                {g.songs.map((song) => (
                                    <article
                                        key={song._id}
                                        className="flex group gap-4  hover:cursor-pointer"
                                    >
                                        {song.cover && (
                                            <TTilt className="h-20 w-20 shrink-0">
                                                <Image
                                                    src={song.cover}
                                                    alt=""
                                                    width={80}
                                                    height={80}
                                                    className="h-20 w-20 rounded object-cover"
                                                />
                                            </TTilt>
                                        )}
                                        <div>
                                            <p className="font-serif text-lg text-text-main group-hover:text-accent">
                                                {song.title} — {song.singer}
                                            </p>
                                            {song.lyric && (
                                                <p className="mt-1 text-sm text-neutral-400 italic">
                                                    “{song.lyric}”
                                                </p>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    ))}
                    {groups.length === 0 && (
                        <p className="text-text-muted text-sm">No songs yet.</p>
                    )}
                </div>
                <Footer />
            </main>
        </>
    )
}
