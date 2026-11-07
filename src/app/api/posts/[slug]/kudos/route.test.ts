import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const kudos = vi.hoisted(() => ({
    readKudos: vi.fn(),
    toggleKudos: vi.fn(),
}))
vi.mock('@/lib/server/content/kudos', () => kudos)

import { GET, POST } from './route'
import { resetRateLimiter } from '@/lib/server/http/rate-limit'

const context = (slug: string) => ({ params: Promise.resolve({ slug }) })
const request = (method: 'GET' | 'POST', ip = '203.0.113.7') =>
    new NextRequest('https://example.test/api/posts/entry/kudos', {
        method,
        headers: { 'x-forwarded-for': ip },
    })

beforeEach(() => {
    vi.clearAllMocks()
    resetRateLimiter()
    vi.stubEnv('KUDOS_SECRET', 'test-secret')
    kudos.readKudos.mockResolvedValue({ kudos: 2, sent: false })
    kudos.toggleKudos.mockResolvedValue({ kudos: 3, sent: true })
})

describe('kudos route', () => {
    it('reads the count for a published post', async () => {
        const res = await GET(request('GET'), context('entry'))
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ kudos: 2, sent: false })
        expect(kudos.readKudos).toHaveBeenCalledWith('entry', null)
    })

    it('answers 400 for a slug it cannot use and 404 for a draft', async () => {
        const bad = await GET(request('GET'), context('a\u0000b'))
        expect(bad.status).toBe(400)
        kudos.readKudos.mockResolvedValueOnce(null)
        expect((await GET(request('GET'), context('draft'))).status).toBe(404)
        kudos.toggleKudos.mockResolvedValueOnce(null)
        expect((await POST(request('POST'), context('draft'))).status).toBe(404)
    })

    it('toggles and sets a signed reader cookie', async () => {
        const res = await POST(request('POST'), context('entry'))
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ kudos: 3, sent: true })
        const cookie = res.headers.get('set-cookie') ?? ''
        expect(cookie).toMatch(/^kudos_id=[0-9a-f-]{36}\.[0-9a-f]{64};/)
        expect(cookie).toContain('HttpOnly')
    })

    it('limits new readers per address with a Retry-After', async () => {
        for (let i = 0; i < 5; i++)
            expect((await POST(request('POST'), context('entry'))).status).toBe(
                200
            )
        const limited = await POST(request('POST'), context('entry'))
        expect(limited.status).toBe(429)
        expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0)
        expect(kudos.toggleKudos).toHaveBeenCalledTimes(5)
    })
})
