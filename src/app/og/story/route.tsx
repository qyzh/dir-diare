import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { parseStoryParams } from '@/lib/shared/share-source'
import { loadImageFonts, STORY } from '../_shared'
import { PostStory } from './_post'
import { QuoteStory } from './_quote'
import { SongStory } from './_song'

export const runtime = 'edge'

/**
 * The story-sized share image, one design per kind: a post is a pin on the
 * footer's survey map, a quote is written by hand on a ruled page, and a
 * song is a waveform horizon stopped at the lyric.
 */
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const story = parseStoryParams(searchParams)
    if (!story) {
        return new Response('Missing text', { status: 400 })
    }
    const { kind, text, by, path, date } = story
    const fonts = await loadImageFonts()

    return new ImageResponse(
        kind === 'post' ? (
            <PostStory title={text} summary={by} path={path} date={date} />
        ) : kind === 'song' ? (
            <SongStory text={text} by={by} />
        ) : (
            <QuoteStory text={text} by={by} date={date} />
        ),
        {
            width: STORY.width,
            height: STORY.height,
            headers: {
                'cache-control':
                    'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400',
            },
            fonts,
        }
    )
}
