import { beforeEach, describe, expect, it, vi } from 'vitest'
import { collectionRoute, itemRoute } from './content-api'
import { ContentConflictError } from '../../shared/content-validation'
import type { ContentKind } from './content-kind'

const adapter = vi.hoisted(() => ({
    auth: vi.fn(),
    tag: vi.fn(),
    path: vi.fn(),
}))
vi.mock('next/cache', () => ({
    revalidateTag: adapter.tag,
    revalidatePath: adapter.path,
}))
vi.mock('./api-helpers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./api-helpers')>()),
    checkAuth: adapter.auth,
}))

interface Thing {
    id: string
    secret: boolean
}

const things: Thing[] = [
    { id: 'a', secret: false },
    { id: 'b', secret: true },
]
const thingKind: ContentKind<Thing> = {
    noun: 'thing',
    plural: 'things',
    param: 'id',
    cacheTag: 'things',
    listPath: '/t',
    detailPaths: ({ key }) => (key ? [`/t/${key}`] : []),
    list: async ({ isAdmin }) => things.filter((t) => isAdmin || !t.secret),
    get: async (key, { isAdmin }) =>
        things.find((t) => t.id === key && (isAdmin || !t.secret)) ?? null,
    create: async (body) => ({ id: 'new', secret: Boolean(body) }),
    update: async (key) => things.find((t) => t.id === key) ?? null,
    remove: async (key) => things.some((t) => t.id === key),
}

const collection = collectionRoute(thingKind)
const item = itemRoute(thingKind)
const at = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (body: unknown) =>
    new Request('https://example.test/api/things', {
        method: 'POST',
        body: JSON.stringify(body),
    })
const anyRequest = new Request('https://example.test/api/things/a')

beforeEach(() => {
    vi.clearAllMocks()
    adapter.auth.mockResolvedValue({ authorized: true })
})

describe('Content-kind HTTP interface', () => {
    it('lists only what the viewer may see', async () => {
        adapter.auth.mockResolvedValue({ authorized: false })
        expect(await (await collection.GET()).json()).toEqual([things[0]])
        adapter.auth.mockResolvedValue({ authorized: true })
        expect(await (await collection.GET()).json()).toEqual(things)
    })

    it('answers a hidden item with the same JSON 404 as a missing one', async () => {
        adapter.auth.mockResolvedValue({ authorized: false })
        for (const id of ['b', 'missing']) {
            const response = await item.GET(anyRequest, at(id))
            expect(response.status).toBe(404)
            expect(await response.json()).toEqual({ error: 'Thing not found' })
        }
    })

    it('creates with a bare 201 body and purges the tag, list, sitemap, rss and nothing else', async () => {
        const response = await collection.POST(post({ any: 1 }))
        expect(response.status).toBe(201)
        expect(await response.json()).toEqual({ id: 'new', secret: true })
        expect(adapter.tag).toHaveBeenCalledWith('things', { expire: 0 })
        expect(adapter.path.mock.calls).toEqual([
            ['/t'],
            ['/sitemap.xml'],
            ['/rss.xml'],
        ])
    })

    it('purges the list, sitemap, rss and detail page on update and delete', async () => {
        expect((await item.PUT(post({}), at('a'))).status).toBe(200)
        expect((await item.DELETE(anyRequest, at('a'))).status).toBe(204)
        expect(adapter.tag).toHaveBeenCalledTimes(2)
        expect(adapter.path.mock.calls).toEqual([
            ['/t'],
            ['/sitemap.xml'],
            ['/rss.xml'],
            ['/t/a'],
            ['/t'],
            ['/sitemap.xml'],
            ['/rss.xml'],
            ['/t/a'],
        ])
    })

    it('returns 404 and purges nothing for a missing item', async () => {
        expect((await item.PUT(post({}), at('zzz'))).status).toBe(404)
        expect((await item.DELETE(anyRequest, at('zzz'))).status).toBe(404)
        expect(adapter.tag).not.toHaveBeenCalled()
    })

    it('rejects every write with a JSON 401 before touching the kind', async () => {
        adapter.auth.mockResolvedValue({
            authorized: false,
            response: Response.json({ error: 'Unauthorized' }, { status: 401 }),
        })
        const writes = [
            collection.POST(post({})),
            item.PUT(post({}), at('a')),
            item.DELETE(anyRequest, at('a')),
        ]
        for (const response of await Promise.all(writes))
            expect(response.status).toBe(401)
        expect(adapter.tag).not.toHaveBeenCalled()
    })

    it('reports a conflict as a 409 with its own message and purges nothing', async () => {
        const guarded = itemRoute({
            ...thingKind,
            remove: async () => {
                throw new ContentConflictError('Thing is still in use')
            },
        })
        const response = await guarded.DELETE(anyRequest, at('a'))
        expect(response.status).toBe(409)
        expect(await response.json()).toEqual({
            error: 'Thing is still in use',
        })
        expect(adapter.tag).not.toHaveBeenCalled()
    })

    it('also purges the cache tags a kind declares as related', async () => {
        const tags = collectionRoute({
            ...thingKind,
            relatedCacheTags: ['posts'],
        })
        await tags.POST(post({}))
        expect(adapter.tag.mock.calls).toEqual([
            ['things', { expire: 0 }],
            ['posts', { expire: 0 }],
        ])
    })

    it('hides internal errors behind a generic 500', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})
        const broken = collectionRoute({
            ...thingKind,
            list: async () => {
                throw new Error('private database host')
            },
        })
        try {
            const response = await broken.GET()
            expect(response.status).toBe(500)
            expect(await response.json()).toEqual({
                error: 'Failed to fetch things',
            })
        } finally {
            log.mockRestore()
        }
    })
})
