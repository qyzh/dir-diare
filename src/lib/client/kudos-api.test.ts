import { describe, expect, it, vi } from 'vitest'
import { fetchKudos, sendKudosToggle } from './kudos-api'

const respond = (status: number, body?: unknown) =>
    vi.fn(
        async () => new Response(body ? JSON.stringify(body) : null, { status })
    )

describe('kudos api', () => {
    it('reads the count with an encoded slug', async () => {
        const fetchImpl = respond(200, { kudos: 4, sent: true })
        expect(await fetchKudos('a b,c', fetchImpl)).toEqual({
            kind: 'ok',
            kudos: 4,
            sent: true,
        })
        expect(fetchImpl).toHaveBeenCalledWith(
            '/api/posts/a%20b%2Cc/kudos',
            undefined
        )
    })

    it('posts a toggle', async () => {
        const fetchImpl = respond(200, { kudos: 1, sent: false })
        await sendKudosToggle('entry', fetchImpl)
        expect(fetchImpl).toHaveBeenCalledWith('/api/posts/entry/kudos', {
            method: 'POST',
        })
    })

    it('tells a rate limit apart from other failures', async () => {
        expect(await sendKudosToggle('entry', respond(429))).toEqual({
            kind: 'rate-limited',
        })
        expect(await sendKudosToggle('entry', respond(404))).toEqual({
            kind: 'failed',
        })
        const offline = vi.fn(async () => {
            throw new TypeError('network')
        })
        expect(await sendKudosToggle('entry', offline)).toEqual({
            kind: 'failed',
        })
    })
})
