import { beforeEach, describe, expect, it, vi } from 'vitest'

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND')
    })
)
const getTagBySlug = vi.hoisted(() => vi.fn())
const getAllTags = vi.hoisted(() => vi.fn())
const getAllPublishedPosts = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({ notFound }))
vi.mock('@/lib/server/content/tags', () => ({ getTagBySlug, getAllTags }))
vi.mock('@/lib/server/content/posts', () => ({ getAllPublishedPosts }))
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
const emptyTag = { slug: 'empty', name: 'Empty' }
const params = (tag: string) => ({ params: Promise.resolve({ tag }) })

beforeEach(() => {
    vi.clearAllMocks()
    getAllTags.mockResolvedValue([usedTag, emptyTag])
    getAllPublishedPosts.mockResolvedValue([
        { _id: '1', tags: ['Used'], publishedAt: '2026-01-01' },
    ])
    getTagBySlug.mockImplementation(async (slug: string) =>
        [usedTag, emptyTag].find((t) => t.slug === slug)
    )
})

describe('/w/tags/[tag]', () => {
    it('renders a tag that has published posts', async () => {
        await expect(TagPage(params('used'))).resolves.toBeTruthy()
        expect(notFound).not.toHaveBeenCalled()
    })

    it('404s for an unknown tag', async () => {
        await expect(TagPage(params('nope'))).rejects.toThrow('NEXT_NOT_FOUND')
    })

    it('404s for a real tag with no published posts', async () => {
        await expect(TagPage(params('empty'))).rejects.toThrow('NEXT_NOT_FOUND')
        expect(await generateMetadata(params('empty'))).toEqual({
            title: 'Tag not found',
        })
    })

    it('only pre-renders tags that have published posts', async () => {
        expect(await generateStaticParams()).toEqual([{ tag: 'used' }])
    })
})
