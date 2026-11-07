import { SITE_URL } from '@/lib/shared/constants'

interface SongsJsonLdProps {
    songs: {
        title: string
        singer: string
        date: string
        lyric?: string
        cover?: string
        _id: string
    }[]
}

export default function SongsJsonLd({ songs }: SongsJsonLdProps) {
    if (songs.length === 0) return null

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Favourite Songs',
        itemListElement: songs.map((song, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
                '@type': 'MusicRecording',
                name: song.title,
                byArtist: {
                    '@type': 'MusicGroup',
                    name: song.singer,
                },
                ...(song.lyric ? { description: song.lyric } : {}),
                datePublished: song.date,
                ...(song.cover ? { image: song.cover } : {}),
                url: `${SITE_URL}/m#${song.date}`,
            },
        })),
    }

    return (
        <script
            type="application/ld+json"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    )
}
