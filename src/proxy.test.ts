import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const lists = vi.hoisted(() => ({
    listTagPageSlugs: vi.fn(),
    listPostPageSlugs: vi.fn(),
    listArtPostPageSlugs: vi.fn(),
}))

vi.mock('@/lib/server/content/tags', () => ({
    listTagPageSlugs: lists.listTagPageSlugs,
}))
vi.mock('@/lib/server/content/posts', () => ({
    listPostPageSlugs: lists.listPostPageSlugs,
}))
vi.mock('@/lib/server/content/art-posts', () => ({
    listArtPostPageSlugs: lists.listArtPostPageSlugs,
}))

import {
    CHECK_TIMEOUT_MS,
    LIST_TTL_MS,
    RELOAD_GAP_MS,
    forgetKnownPages,
    proxy,
} from './proxy'

const request = (path: string) =>
    new NextRequest(`https://dir-diare.test${path}`)

const rewrite = (response: Response) =>
    response.headers.get('x-middleware-rewrite')

const START = new Date('2026-11-21T00:00:00Z').getTime()

beforeEach(() => {
    vi.clearAllMocks()
    forgetKnownPages()
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(START)
    lists.listTagPageSlugs.mockResolvedValue(['used'])
    lists.listPostPageSlugs.mockResolvedValue(['used'])
    lists.listArtPostPageSlugs.mockResolvedValue(['used'])
})

afterEach(() => {
    vi.useRealTimers()
})

/** Moves the clock past the reload gap, so the next unknown key reloads. */
const pastReloadGap = () => vi.setSystemTime(Date.now() + RELOAD_GAP_MS + 1)

describe('detail page 404 proxy', () => {
    const routes = [
        ['tag', '/w/tags', lists.listTagPageSlugs],
        ['post', '/w', lists.listPostPageSlugs],
        ['project', '/l', lists.listArtPostPageSlugs],
    ] as const

    for (const [name, base, list] of routes) {
        it(`lets an existing ${name} through`, async () => {
            const response = await proxy(request(`${base}/used`))

            expect(list).toHaveBeenCalledOnce()
            expect(response.status).toBe(200)
            expect(rewrite(response)).toBeNull()
        })

        it(`rewrites a missing ${name} to a real 404 page`, async () => {
            const response = await proxy(request(`${base}/nope`))

            expect(response.status).toBe(404)
            expect(rewrite(response)).toContain('/_not-found')
        })

        it(`passes a ${name} through when the list cannot be read`, async () => {
            const error = vi
                .spyOn(console, 'error')
                .mockImplementation(() => {})
            list.mockRejectedValue(new Error('database unreachable'))
            const response = await proxy(request(`${base}/any`))

            expect(response.status).toBe(200)
            expect(rewrite(response)).toBeNull()
            expect(error).toHaveBeenCalled()
            error.mockRestore()
        })
    }

    it('reads the tag list, never the post list, for a tag path', async () => {
        await proxy(request('/w/tags/used'))
        expect(lists.listTagPageSlugs).toHaveBeenCalled()
        expect(lists.listPostPageSlugs).not.toHaveBeenCalled()
    })

    it('lets a bare /w/tags index path through without querying lists', async () => {
        for (const path of ['/w/tags', '/w/tags/']) {
            const response = await proxy(request(path))
            expect(response.status).toBe(200)
            expect(rewrite(response)).toBeNull()
        }
        expect(lists.listPostPageSlugs).not.toHaveBeenCalled()
        expect(lists.listTagPageSlugs).not.toHaveBeenCalled()
    })

    it('accepts a trailing slash', async () => {
        expect((await proxy(request('/w/tags/used/'))).status).toBe(200)
        expect((await proxy(request('/w/tags/nope/'))).status).toBe(404)
    })

    it('looks up the decoded key', async () => {
        lists.listTagPageSlugs.mockResolvedValue(['two words'])
        const response = await proxy(request('/w/tags/two%20words'))

        expect(response.status).toBe(200)
    })

    it('treats malformed encoding as not found', async () => {
        const response = await proxy(request('/w/tags/%E0%A4%A'))

        expect(lists.listTagPageSlugs).not.toHaveBeenCalled()
        expect(response.status).toBe(404)
    })

    it('ignores paths that are not a single detail segment', async () => {
        for (const path of [
            '/w',
            '/w/',
            '/w/tags/a/b',
            '/w/a/b',
            '/l',
            '/l/a/b',
            '/n',
            '/m/anything',
        ]) {
            const response = await proxy(request(path))
            expect(response.status).toBe(200)
        }
        expect(lists.listTagPageSlugs).not.toHaveBeenCalled()
        expect(lists.listPostPageSlugs).not.toHaveBeenCalled()
        expect(lists.listArtPostPageSlugs).not.toHaveBeenCalled()
    })
})

describe('keeping the list of pages', () => {
    it('answers many pages from one read', async () => {
        lists.listPostPageSlugs.mockResolvedValue(['a', 'b', 'c'])
        for (const slug of ['a', 'b', 'c', 'a']) {
            expect((await proxy(request(`/w/${slug}`))).status).toBe(200)
        }
        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()
    })

    it('shares one read between requests that arrive together', async () => {
        lists.listPostPageSlugs.mockResolvedValue(['a', 'b'])
        const responses = await Promise.all([
            proxy(request('/w/a')),
            proxy(request('/w/b')),
            proxy(request('/w/a')),
        ])
        expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()
    })

    it('keeps the lists of different kinds apart', async () => {
        await proxy(request('/w/used'))
        await proxy(request('/l/used'))

        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()
        expect(lists.listArtPostPageSlugs).toHaveBeenCalledOnce()
    })

    it('reloads the list for an unknown key, so a new Post shows at once', async () => {
        await proxy(request('/w/used'))
        lists.listPostPageSlugs.mockResolvedValue(['used', 'new-post'])
        pastReloadGap()

        const response = await proxy(request('/w/new-post'))

        expect(response.status).toBe(200)
        expect(lists.listPostPageSlugs).toHaveBeenCalledTimes(2)
    })

    it('reloads at most once per gap, however many unknown keys arrive', async () => {
        await proxy(request('/w/used'))
        for (const slug of ['x1', 'x2', 'x3', 'x4']) {
            expect((await proxy(request(`/w/${slug}`))).status).toBe(404)
        }
        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()

        pastReloadGap()
        await proxy(request('/w/x5'))
        await proxy(request('/w/x6'))
        expect(lists.listPostPageSlugs).toHaveBeenCalledTimes(2)
    })

    it('reads the list again once it has expired', async () => {
        await proxy(request('/w/used'))

        vi.setSystemTime(START + LIST_TTL_MS - 1)
        await proxy(request('/w/used'))
        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()

        vi.setSystemTime(START + LIST_TTL_MS + 1)
        await proxy(request('/w/used'))
        expect(lists.listPostPageSlugs).toHaveBeenCalledTimes(2)
    })

    it('never keeps a failed read', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        lists.listPostPageSlugs.mockRejectedValueOnce(new Error('down'))
        expect((await proxy(request('/w/nope'))).status).toBe(200)

        expect((await proxy(request('/w/nope'))).status).toBe(404)
        expect(lists.listPostPageSlugs).toHaveBeenCalledTimes(2)
        error.mockRestore()
    })
})

describe('a slow database', () => {
    it('passes the request through after the time limit and keeps the late list', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        let finish: (keys: string[]) => void = () => {}
        lists.listPostPageSlugs.mockReturnValueOnce(
            new Promise<string[]>((resolve) => (finish = resolve))
        )

        const pending = proxy(request('/w/nope'))
        await vi.advanceTimersByTimeAsync(CHECK_TIMEOUT_MS)
        const response = await pending

        expect(response.status).toBe(200)
        expect(rewrite(response)).toBeNull()
        expect(warn).toHaveBeenCalled()

        finish(['used'])
        await vi.advanceTimersByTimeAsync(0)
        expect((await proxy(request('/w/nope'))).status).toBe(404)
        expect((await proxy(request('/w/used'))).status).toBe(200)
        expect(lists.listPostPageSlugs).toHaveBeenCalledOnce()
        warn.mockRestore()
    })

    it('answers normally when the list arrives within the limit', async () => {
        lists.listPostPageSlugs.mockReturnValueOnce(
            new Promise<string[]>((resolve) =>
                setTimeout(() => resolve(['used']), CHECK_TIMEOUT_MS - 100)
            )
        )
        const pending = proxy(request('/w/nope'))
        await vi.advanceTimersByTimeAsync(CHECK_TIMEOUT_MS - 100)

        expect((await pending).status).toBe(404)
    })
})
