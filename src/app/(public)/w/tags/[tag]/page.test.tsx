import { beforeEach, describe, expect, it, vi } from 'vitest'

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND')
    })
)
const getTagPage = vi.hoisted(() => vi.fn())
const getTagsWithPublishedPosts = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({ notFound }))
vi.mock('@/lib/server/content/tags', () => ({
    getTagPage,
    getTagsWithPublishedPosts,
}))
vi.mock('@/components/shell/footer', () => ({ default: () => null }))
vi.mock('@/components/article/journal-post-row', () => ({
    JournalPostRow: () => null,
}))
vi.mock('@/components/motion/t-stagger', () => ({
    TStagger: () => null,
    TStaggerLine: () => null,
}))
vi.mock('@/components/shell/page-header', () => ({ PageHeader: () => null }))

import TagPage, { generateMetadata, generateStaticParams } from './page'

const usedTag = { slug: 'used', name: 'Used' }
const usedPosts = [{ _id: '1', tags: ['Used'], publishedAt: '2026-01-01' }]
const params = (tag: string) => ({ params: Promise.resolve({ tag }) })

beforeEach(() => {
    vi.clearAllMocks()
    // The lib decides which Tags have a page; the page renders or 404s.
    getTagsWithPublishedPosts.mockResolvedValue([usedTag])
    getTagPage.mockImplementation(async (slug: string) =>
        slug === 'used' ? { tag: usedTag, posts: usedPosts } : null
    )
})

describe('/w/tags/[tag]', () => {
    it('renders a tag that has published posts', async () => {
        await expect(TagPage(params('used'))).resolves.toBeTruthy()
        expect(notFound).not.toHaveBeenCalled()
    })

    it('404s when the tag has no page', async () => {
        await expect(TagPage(params('empty'))).rejects.toThrow('NEXT_NOT_FOUND')
        expect(await generateMetadata(params('empty'))).toEqual({
            title: 'Tag Not Found',
            robots: { index: false, follow: false },
        })
    })

    it('only pre-renders tags that have published posts', async () => {
        expect(await generateStaticParams()).toEqual([{ tag: 'used' }])
    })
})
