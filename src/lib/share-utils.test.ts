import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
    downloadStoryImage,
    getStoryShare,
    shareStoryImage,
} from './share-utils'

describe('Sharing source identity', () => {
    it.each([
        [
            {
                kind: 'post' as const,
                slug: 'work',
                title: 'Work',
                path: '/l/work',
            },
            '/l/work',
        ],
        [
            {
                kind: 'post' as const,
                slug: 'entry',
                title: 'Entry',
                path: '/w/entry',
            },
            '/w/entry',
        ],
        [
            {
                kind: 'song' as const,
                id: 'song1',
                title: 'Title',
                singer: 'Singer',
            },
            '/m#song1',
        ],
        [{ kind: 'quote' as const, id: 'note1', note: 'A note' }, '/n#note1'],
    ])(
        'uses the same source for copied links and story footers',
        (source, path) => {
            const result = getStoryShare(source)
            expect(result.shareUrl).toBe(`https://dir.kyxis.my.id${path}`)
            expect(result.text).toContain(result.shareUrl)
            expect(
                new URL(
                    result.storyUrl,
                    'https://dir.kyxis.my.id'
                ).searchParams.get('path')
            ).toBe(path)
        }
    )

    it('keeps attribution and uses a title when a song has no lyric', () => {
        expect(
            getStoryShare({
                kind: 'quote',
                id: 'q',
                note: 'A note',
                author: 'Writer',
                source: 'Book',
            }).text
        ).toContain('“A note” — Writer — Book')
        const song = getStoryShare({
            kind: 'song',
            id: 's',
            title: 'Title',
            singer: 'Singer',
            lyric: '',
        })
        expect(
            new URL(song.storyUrl, 'https://example.test').searchParams.get(
                'text'
            )
        ).toBe('Title')
    })
})

describe('Story image delivery through browser adapters', () => {
    const story = {
        storyUrl: '/og/story?text=Hello',
        filename: 'story.png',
        title: 'Hello',
        text: 'Hello via source',
    }
    const click = vi.fn()
    const remove = vi.fn()
    const open = vi.fn()
    const share = vi.fn()
    const canShare = vi.fn()

    beforeEach(() => {
        vi.useFakeTimers()
        vi.clearAllMocks()
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValue(
                    new Response(new Blob(['image'], { type: 'image/png' }))
                )
        )
        vi.stubGlobal('document', {
            createElement: () => ({ click, remove }),
            body: { appendChild: vi.fn() },
        })
        vi.stubGlobal('window', { open })
        vi.stubGlobal('navigator', { share, canShare })
        canShare.mockReturnValue(true)
        share.mockResolvedValue(undefined)
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:story')
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.runOnlyPendingTimers()
        vi.useRealTimers()
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
    })

    it('shares one fetched image with its source text', async () => {
        expect(await shareStoryImage(story)).toBe('shared')
        expect(fetch).toHaveBeenCalledTimes(1)
        expect(share).toHaveBeenCalledWith({
            files: [expect.any(File)],
            title: story.title,
            text: story.text,
        })
        expect(click).not.toHaveBeenCalled()
    })

    it('treats cancellation as cancellation without downloading', async () => {
        share.mockRejectedValue(new DOMException('Cancelled', 'AbortError'))
        expect(await shareStoryImage(story)).toBe('cancelled')
        expect(click).not.toHaveBeenCalled()
        expect(open).not.toHaveBeenCalled()
    })

    it.each(['unsupported', 'failed', 'canShare throws'])(
        'reuses the fetched blob when native sharing is %s',
        async (reason) => {
            if (reason === 'unsupported') canShare.mockReturnValue(false)
            if (reason === 'failed')
                share.mockRejectedValue(new Error('Not allowed'))
            if (reason === 'canShare throws')
                canShare.mockImplementationOnce(() => {
                    throw new Error('Unsupported file')
                })
            expect(await shareStoryImage(story)).toBe('downloaded')
            expect(fetch).toHaveBeenCalledTimes(1)
            expect(click).toHaveBeenCalledOnce()
            expect(remove).toHaveBeenCalledOnce()
        }
    )

    it('opens the image on an HTTP failure and supports direct downloads', async () => {
        vi.mocked(fetch).mockResolvedValueOnce(
            new Response('Failed', { status: 500 })
        )
        expect(await shareStoryImage(story)).toBe('opened')
        expect(open).toHaveBeenCalledWith(
            story.storyUrl,
            '_blank',
            'noopener,noreferrer'
        )
        expect(await downloadStoryImage(story.storyUrl, story.filename)).toBe(
            'downloaded'
        )
        expect(click).toHaveBeenCalledOnce()
    })
})
