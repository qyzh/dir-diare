import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SITE_URL } from '@/lib/shared/constants'

const mocks = vi.hoisted(() => ({
    getAllPublishedPosts: vi.fn(),
    getAllArtPosts: vi.fn(),
    getTagsWithPublishedPosts: vi.fn(),
    getAllNotes: vi.fn(),
    getAllSongs: vi.fn(),
}))

vi.mock('@/lib/server/content/posts', () => ({
    getAllPublishedPosts: mocks.getAllPublishedPosts,
}))
vi.mock('@/lib/server/content/art-posts', () => ({
    getAllArtPosts: mocks.getAllArtPosts,
}))
vi.mock('@/lib/server/content/tags', () => ({
    getTagsWithPublishedPosts: mocks.getTagsWithPublishedPosts,
}))
vi.mock('@/lib/server/content/notes', () => ({
    getAllNotes: mocks.getAllNotes,
}))
vi.mock('@/lib/server/content/songs', () => ({
    getAllSongs: mocks.getAllSongs,
}))

import sitemap from './sitemap'

beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAllPublishedPosts.mockResolvedValue([
        {
            _id: 'p1',
            slug: 'hello-world',
            title: 'Hello World',
            content: 'Body',
            publishedAt: '2026-03-01T00:00:00.000Z',
            updatedAt: '2026-03-05T00:00:00.000Z',
            tags: ['Notes'],
            author: 'qyzh',
            status: 'published',
        },
    ])
    mocks.getAllArtPosts.mockResolvedValue([
        {
            _id: 'a1',
            slug: 'pixel-lab',
            title: 'Pixel Lab',
            content: 'Art',
            publishedAt: '2026-02-10T00:00:00.000Z',
            author: 'qyzh',
        },
    ])
    mocks.getTagsWithPublishedPosts.mockResolvedValue([
        {
            _id: 't1',
            name: 'Notes',
            slug: 'notes',
            createdAt: '2026-01-01T00:00:00.000Z',
        },
    ])
    mocks.getAllNotes.mockResolvedValue([
        {
            _id: 'n1',
            note: 'A quote',
            date: '04 Juli 2025',
        },
    ])
    mocks.getAllSongs.mockResolvedValue([
        {
            _id: 's1',
            title: 'Track',
            singer: 'Artist',
            date: '2026-04-01T00:00:00.000Z',
        },
    ])
})

describe('sitemap', () => {
    it('emits static, post, project, and active tag routes without duplicates', async () => {
        const entries = await sitemap()
        const urls = entries.map((e) => e.url)

        expect(new Set(urls).size).toBe(urls.length)
        expect(urls).toEqual([
            SITE_URL,
            `${SITE_URL}/about`,
            `${SITE_URL}/w`,
            `${SITE_URL}/w/tags`,
            `${SITE_URL}/n`,
            `${SITE_URL}/l`,
            `${SITE_URL}/m`,
            `${SITE_URL}/g`,
            `${SITE_URL}/w/hello-world`,
            `${SITE_URL}/l/pixel-lab`,
            `${SITE_URL}/w/tags/notes`,
        ])
    })

    it('derives real lastModified dates and omits synthetic dates on static pages', async () => {
        const entries = await sitemap()
        const byPath = new Map(
            entries.map((e) => [e.url.slice(SITE_URL.length) || '/', e])
        )

        expect(byPath.get('/')?.lastModified).toBe('2026-04-01T00:00:00.000Z')
        expect(byPath.get('/w')?.lastModified).toBe('2026-03-05T00:00:00.000Z')
        expect(byPath.get('/w/tags')?.lastModified).toBe(
            '2026-03-05T00:00:00.000Z'
        )
        expect(byPath.get('/l')?.lastModified).toBe('2026-02-10T00:00:00.000Z')
        expect(byPath.get('/n')?.lastModified).toBe('2025-07-04T00:00:00.000Z')
        expect(byPath.get('/m')?.lastModified).toBe('2026-04-01T00:00:00.000Z')
        expect(byPath.get('/about')?.lastModified).toBeUndefined()
        expect(byPath.get('/g')?.lastModified).toBeUndefined()
        expect(byPath.get('/w/hello-world')?.lastModified).toBe(
            '2026-03-05T00:00:00.000Z'
        )
        expect(byPath.get('/w/tags/notes')?.lastModified).toBe(
            '2026-03-05T00:00:00.000Z'
        )
    })
})
