import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SITE_URL } from '@/lib/shared/constants'

const mocks = vi.hoisted(() => ({
    getAllPublishedPosts: vi.fn(),
    getAllArtPosts: vi.fn(),
}))

vi.mock('@/lib/server/content/posts', () => ({
    getAllPublishedPosts: mocks.getAllPublishedPosts,
}))
vi.mock('@/lib/server/content/art-posts', () => ({
    getAllArtPosts: mocks.getAllArtPosts,
}))

import { GET } from './route'

beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAllPublishedPosts.mockResolvedValue([
        {
            _id: 'p1',
            slug: 'hello',
            title: 'Hello',
            content: 'Body',
            summary: 'Intro',
            publishedAt: '2026-03-01T00:00:00.000Z',
            tags: ['notes'],
            author: 'qyzh',
            status: 'published',
        },
    ])
    mocks.getAllArtPosts.mockResolvedValue([
        {
            _id: 'a1',
            slug: 'lab',
            title: 'Lab',
            content: 'Work',
            publishedAt: '2026-03-02T00:00:00.000Z',
            author: 'qyzh',
        },
    ])
})

describe('GET /rss.xml', () => {
    it('returns RSS XML with cache headers and journal + project items', async () => {
        const response = await GET()
        const body = await response.text()

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe(
            'application/rss+xml; charset=utf-8'
        )
        expect(response.headers.get('cache-control')).toBe(
            'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'
        )
        expect(body).toContain(`${SITE_URL}/w/hello`)
        expect(body).toContain(`${SITE_URL}/l/lab`)
    })
})
