import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
    clampSummary,
    clampText,
    describeShareOutcome,
    downloadStoryImage,
    getStoryShare,
    parseStoryParams,
    shareStoryImage,
} from './share-source'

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
            expect(result.shareUrl).toBe(`https://dir-diare.vercel.app${path}`)
            expect(result.text).toContain(result.shareUrl)
            expect(
                new URL(
                    result.storyUrl,
                    'https://dir-diare.vercel.app'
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

    it('credits only the author on a quote story image', () => {
        const story = (author?: string) =>
            new URL(
                getStoryShare({
                    kind: 'quote',
                    id: 'q',
                    note: 'A note',
                    author,
                    source: 'Book',
                }).storyUrl,
                'https://example.test'
            ).searchParams.get('by')
        expect(story('Writer')).toBe('Writer')
        expect(story(undefined)).toBeNull()
    })
})

describe('A selected excerpt keeps its Share source', () => {
    const excerpt = {
        kind: 'excerpt' as const,
        slug: 'hello-world',
        title: 'Hello World',
        text: 'word '.repeat(80),
        path: '/w/hello-world',
    }

    it('links back to the Post it was selected from', () => {
        const story = getStoryShare(excerpt)
        expect(story.kind).toBe('quote')
        expect(story.shareUrl).toBe(
            'https://dir-diare.vercel.app/w/hello-world'
        )
        expect(story.text).toMatch(/— Hello World\n— via https:\/\//)
        expect(story.title).toBe('Hello World — dir-diare')
        expect(story.filename).toBe('dir-diare-quote-hello-world.png')
        const params = new URL(story.storyUrl, 'https://x.test').searchParams
        expect(params.get('id')).toBe('hello-world')
        expect(params.get('path')).toBe('/w/hello-world')
        expect(params.get('by')).toBe('Hello World')
    })

    it('clamps copy, system-share and image text to their own limits', () => {
        const story = getStoryShare(excerpt)
        const quoted = (text: string) => /“(.*)”/.exec(text)![1]
        expect(quoted(story.text).length).toBeLessThanOrEqual(281)
        expect(quoted(story.shareText).length).toBeLessThanOrEqual(141)
        expect(story.shareText).not.toContain('via')
        expect(story.preview.length).toBeLessThanOrEqual(65)
        const image = new URL(story.storyUrl, 'https://x.test').searchParams
        expect(image.get('text')!.length).toBeLessThanOrEqual(221)
    })

    it('links an excerpt of an art post to its own path', () => {
        const story = getStoryShare({ ...excerpt, path: '/l/hello-world' })
        expect(story.shareUrl).toBe(
            'https://dir-diare.vercel.app/l/hello-world'
        )
    })
})

describe('Story query-string contract', () => {
    it.each([
        { kind: 'quote' as const, id: 'n1', note: 'A note', author: 'Me' },
        {
            kind: 'song' as const,
            id: 's1',
            title: 'T',
            singer: 'S',
            lyric: 'La',
        },
        { kind: 'post' as const, slug: 'p', title: 'P', path: '/l/p' },
    ])('is read back the way it was written for a $kind', (source) => {
        const story = getStoryShare(source)
        const read = parseStoryParams(
            new URL(story.storyUrl, 'https://x.test').searchParams
        )
        expect(read).toMatchObject({ kind: source.kind })
        expect(read!.path).toBe(
            new URL(story.shareUrl).pathname +
                (source.kind === 'song'
                    ? '#s1'
                    : source.kind === 'quote'
                      ? '#n1'
                      : '')
        )
    })

    it('rejects a missing text and fills defaults for a missing path', () => {
        expect(
            parseStoryParams(new URLSearchParams({ kind: 'song' }))
        ).toBeNull()
        expect(
            parseStoryParams(
                new URLSearchParams({ kind: 'song', text: 'x', id: 'a' })
            )!.path
        ).toBe('/m#a')
        expect(
            parseStoryParams(new URLSearchParams({ text: 'x', id: 'b' }))!.path
        ).toBe('/n#b')
        expect(
            parseStoryParams(
                new URLSearchParams({ kind: 'post', text: 'x', id: 'c' })
            )!.path
        ).toBe('/w/c')
        expect(
            parseStoryParams(new URLSearchParams({ text: 'x', path: 'w/z' }))!
                .path
        ).toBe('/w/z')
    })

    it('clamps text by kind and caps the id label', () => {
        const long = 'word '.repeat(100)
        const lengths = (kind: string) =>
            parseStoryParams(new URLSearchParams({ kind, text: long }))!.text
                .length
        expect(lengths('quote')).toBeLessThanOrEqual(221)
        expect(lengths('post')).toBeLessThanOrEqual(161)
        expect(lengths('song')).toBeLessThanOrEqual(141)
        expect(
            parseStoryParams(
                new URLSearchParams({ text: 'x', id: 'a'.repeat(40) })
            )!.idLabel
        ).toHaveLength(24)
    })
})

describe('Shared text helpers', () => {
    it('clamps on a word boundary and collapses whitespace', () => {
        expect(clampText('  a   b  ', 10)).toBe('a b')
        expect(clampText('alpha beta gamma delta', 12)).toBe('alpha beta\u2026')
    })

    it('treats an empty card summary as absent', () => {
        expect(clampSummary(null)).toBeNull()
        expect(clampSummary('   ')).toBeNull()
        expect(clampSummary('Short')).toBe('Short')
    })

    it('words each share outcome once and stays silent on cancel', () => {
        expect(describeShareOutcome('shared')).toBe('Shared')
        expect(describeShareOutcome('downloaded')).toMatch(/^Downloaded/)
        expect(describeShareOutcome('opened')).toMatch(/^Opened/)
        expect(describeShareOutcome('cancelled')).toBeNull()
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

    it('hands the system share sheet the shorter text when a source has one', async () => {
        await shareStoryImage({ ...story, shareText: 'Short' })
        expect(share).toHaveBeenCalledWith(
            expect.objectContaining({ text: 'Short' })
        )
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
