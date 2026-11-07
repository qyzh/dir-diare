import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
    describeDownload,
    describeShareOutcome,
    downloadStoryImage,
    shareStoryImage,
} from './share-delivery'

describe('Share outcome wording', () => {
    it('words each share outcome once and stays silent on cancel', () => {
        expect(describeShareOutcome('shared')).toBe('Shared')
        expect(describeShareOutcome('downloaded')).toMatch(/^Downloaded/)
        expect(describeShareOutcome('opened')).toMatch(/^Opened/)
        expect(describeShareOutcome('cancelled')).toBeNull()
    })

    it('words a saved download and the open-in-tab fallback', () => {
        expect(describeDownload('downloaded')).toBe('Image saved')
        expect(describeDownload('opened')).toBe(
            'Opened in new tab — hold to save'
        )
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
