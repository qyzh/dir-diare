import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const checks = vi.hoisted(() => ({
    tagPageExists: vi.fn(),
    postPageExists: vi.fn(),
    artPostPageExists: vi.fn(),
}))

vi.mock('@/lib/server/content/tags', () => ({
    tagPageExists: checks.tagPageExists,
}))
vi.mock('@/lib/server/content/posts', () => ({
    postPageExists: checks.postPageExists,
}))
vi.mock('@/lib/server/content/art-posts', () => ({
    artPostPageExists: checks.artPostPageExists,
}))

import { forgetKnownPages, proxy } from './proxy'

const request = (path: string) =>
    new NextRequest(`https://dir-diare.test${path}`)

const rewrite = (response: Response) =>
    response.headers.get('x-middleware-rewrite')

beforeEach(() => {
    vi.clearAllMocks()
    forgetKnownPages()
    checks.tagPageExists.mockResolvedValue(true)
    checks.postPageExists.mockResolvedValue(true)
    checks.artPostPageExists.mockResolvedValue(true)
})

afterEach(() => {
    vi.useRealTimers()
})

describe('detail page 404 proxy', () => {
    const routes = [
        ['tag', '/w/tags', checks.tagPageExists],
        ['post', '/w', checks.postPageExists],
        ['project', '/l', checks.artPostPageExists],
    ] as const

    for (const [name, base, check] of routes) {
        it(`lets an existing ${name} through`, async () => {
            const response = await proxy(request(`${base}/used`))

            expect(check).toHaveBeenCalledWith('used')
            expect(response.status).toBe(200)
            expect(rewrite(response)).toBeNull()
        })

        it(`rewrites a missing ${name} to a real 404 page`, async () => {
            check.mockResolvedValue(false)
            const response = await proxy(request(`${base}/nope`))

            expect(check).toHaveBeenCalledWith('nope')
            expect(response.status).toBe(404)
            expect(rewrite(response)).toContain('/_not-found')
        })

        it(`passes a ${name} through when the check fails`, async () => {
            const error = vi
                .spyOn(console, 'error')
                .mockImplementation(() => {})
            check.mockRejectedValue(new Error('database unreachable'))
            const response = await proxy(request(`${base}/any`))

            expect(response.status).toBe(200)
            expect(rewrite(response)).toBeNull()
            expect(error).toHaveBeenCalled()
            error.mockRestore()
        })
    }

    it('checks a tag, never a post, for a tag path', async () => {
        await proxy(request('/w/tags/used'))
        expect(checks.tagPageExists).toHaveBeenCalledWith('used')
        expect(checks.postPageExists).not.toHaveBeenCalled()
    })

    it('answers a bare /w/tags through the post check', async () => {
        checks.postPageExists.mockResolvedValue(false)
        const response = await proxy(request('/w/tags'))

        expect(checks.postPageExists).toHaveBeenCalledWith('tags')
        expect(checks.tagPageExists).not.toHaveBeenCalled()
        expect(response.status).toBe(404)
    })

    it('accepts a trailing slash', async () => {
        checks.tagPageExists.mockResolvedValue(false)
        const response = await proxy(request('/w/tags/nope/'))

        expect(checks.tagPageExists).toHaveBeenCalledWith('nope')
        expect(response.status).toBe(404)
    })

    it('checks the decoded key', async () => {
        checks.tagPageExists.mockResolvedValue(false)
        const response = await proxy(request('/w/tags/two%20words'))

        expect(checks.tagPageExists).toHaveBeenCalledWith('two words')
        expect(response.status).toBe(404)
    })

    it('treats malformed encoding as not found', async () => {
        const response = await proxy(request('/w/tags/%E0%A4%A'))

        expect(checks.tagPageExists).not.toHaveBeenCalled()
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
        expect(checks.tagPageExists).not.toHaveBeenCalled()
        expect(checks.postPageExists).not.toHaveBeenCalled()
        expect(checks.artPostPageExists).not.toHaveBeenCalled()
    })
})

describe('remembering pages that exist', () => {
    it('skips the check for a page it found a moment ago', async () => {
        await proxy(request('/w/hello'))
        const again = await proxy(request('/w/hello'))

        expect(checks.postPageExists).toHaveBeenCalledTimes(1)
        expect(again.status).toBe(200)
    })

    it('keeps pages of different kinds apart', async () => {
        await proxy(request('/w/same'))
        await proxy(request('/l/same'))

        expect(checks.postPageExists).toHaveBeenCalledTimes(1)
        expect(checks.artPostPageExists).toHaveBeenCalledTimes(1)
    })

    it('never remembers a missing page, so a new one shows at once', async () => {
        checks.postPageExists.mockResolvedValueOnce(false)
        const before = await proxy(request('/w/new-post'))
        const after = await proxy(request('/w/new-post'))

        expect(before.status).toBe(404)
        expect(after.status).toBe(200)
        expect(checks.postPageExists).toHaveBeenCalledTimes(2)
    })

    it('checks again once the memory has expired', async () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-11-04T00:00:00Z'))
        await proxy(request('/w/hello'))

        vi.setSystemTime(new Date('2026-11-04T00:04:59Z'))
        await proxy(request('/w/hello'))
        expect(checks.postPageExists).toHaveBeenCalledTimes(1)

        vi.setSystemTime(new Date('2026-11-04T00:05:01Z'))
        await proxy(request('/w/hello'))
        expect(checks.postPageExists).toHaveBeenCalledTimes(2)
    })
})
