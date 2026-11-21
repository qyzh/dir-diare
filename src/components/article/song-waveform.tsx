import { getImageMetaForSrc } from '@/lib/server/storage/images'
import { ManagedImage } from '@/components/ui/managed-image'
import type { CSSProperties } from 'react'
import { songWaveform } from '@/lib/shared/song-waveform'

interface SongWaveformProps {
    title: string
    singer: string
    cover?: string
}

/**
 * The square at the start of a song row: a pixel waveform on 8px graph
 * paper, drawn from the song's title and singer. A song with a cover shows
 * the cover in the same frame instead. Hovering the row (`.song-row` in
 * global.css) moves the playhead and lights the bars it passes.
 */
export async function SongWaveform({
    title,
    singer,
    cover,
}: SongWaveformProps) {
    if (cover) {
        const meta = await getImageMetaForSrc(cover)
        return (
            <div className="song-wave song-wave-cover">
                <ManagedImage
                    src={cover}
                    blurDataURL={meta?.blurDataURL}
                    style={{ objectFit: 'cover' }}
                    alt={`${title} cover`}
                    width={112}
                    height={64}
                    sizes="112px"
                    className="h-full w-full object-cover"
                />
            </div>
        )
    }
    return (
        <div aria-hidden className="song-wave">
            {songWaveform(title, singer).map((level, i) => (
                <i
                    key={i}
                    data-level={level}
                    style={{ '--i': i } as CSSProperties}
                />
            ))}
        </div>
    )
}
