import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SITE_URL } from '@/lib/shared/constants'
import SongsJsonLd from './songs-json-ld'

function parseScriptJson(html: string) {
    const match = html.match(
        /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/
    )
    if (!match) throw new Error('Expected JSON-LD script tag')
    return JSON.parse(match[1])
}

describe('SongsJsonLd', () => {
    it('renders nothing when there are no songs', () => {
        expect(renderToStaticMarkup(<SongsJsonLd songs={[]} />)).toBe('')
    })

    it('uses #_id fragment URLs, resolves relative covers, and escapes </script>', () => {
        const html = renderToStaticMarkup(
            <SongsJsonLd
                songs={[
                    {
                        _id: 'song-123',
                        title: 'Track </script>',
                        singer: 'Artist',
                        date: '2026-04-01',
                        lyric: 'A line',
                        cover: '/api/images/507f1f77bcf86cd799439011',
                    },
                ]}
            />
        )

        expect(html).toContain('\\u003c/script>')

        const data = parseScriptJson(html)
        expect(data).toMatchObject({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Favourite Songs',
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    item: {
                        '@type': 'MusicRecording',
                        name: 'Track </script>',
                        byArtist: {
                            '@type': 'MusicGroup',
                            name: 'Artist',
                        },
                        description: 'A line',
                        datePublished: '2026-04-01',
                        image: `${SITE_URL}/api/images/507f1f77bcf86cd799439011`,
                        url: `${SITE_URL}/m#song-123`,
                    },
                },
            ],
        })
    })
})
