import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { ContentConflictError } from '@/lib/shared/content-validation'

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    updatePost: vi.fn(),
    revalidateTag: vi.fn(),
    revalidatePath: vi.fn(),
}))
vi.mock('@/lib/server/http/api-helpers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/server/http/api-helpers')>()),
    checkAuth: mocks.auth,
}))
vi.mock('@/lib/server/content/posts', async (importOriginal) => {
    const actual =
        await importOriginal<typeof import('@/lib/server/content/posts')>()
    return {
        ...actual,
        postKind: { ...actual.postKind, update: mocks.updatePost },
    }
})
vi.mock('next/cache', () => ({
    unstable_cache: (fn: unknown) => fn,
    revalidateTag: mocks.revalidateTag,
    revalidatePath: mocks.revalidatePath,
}))
vi.mock('@/lib/server/storage/mongodb', () => ({
    default: Promise.resolve({
        db: () => {
            throw new Error('no database in route tests')
        },
    }),
}))

import { PUT } from './route'

const context = { params: Promise.resolve({ slug: 'old' }) }
const put = (body: unknown) =>
    PUT(
        new NextRequest('https://example.test/api/posts/old', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }),
        context
    )
const body = { title: 'Title', content: 'Text', slug: 'fresh' }

beforeEach(() => {
    vi.clearAllMocks()
    mocks.auth.mockResolvedValue({ authorized: true })
    mocks.updatePost.mockResolvedValue({ slug: 'fresh', title: 'Title' })
})

describe('PUT /api/posts/[slug] with a new slug', () => {
    it('refuses anyone who is not an admin before reading or writing', async () => {
        mocks.auth.mockResolvedValue({
            authorized: false,
            response: Response.json({ error: 'Unauthorized' }, { status: 401 }),
        })
        const response = await put(body)
        expect(response.status).toBe(401)
        expect(mocks.updatePost).not.toHaveBeenCalled()
        expect(mocks.revalidatePath).not.toHaveBeenCalled()
    })

    it('saves for an admin and purges the old and new address, lists and related caches', async () => {
        const response = await put(body)
        expect(response.status).toBe(200)
        expect(mocks.updatePost).toHaveBeenCalledWith('old', body)
        const paths = mocks.revalidatePath.mock.calls.map(([path]) => path)
        expect(paths).toEqual(
            expect.arrayContaining([
                '/w',
                '/w/old',
                '/w/fresh',
                '/sitemap.xml',
                '/rss.xml',
            ])
        )
        const tags = mocks.revalidateTag.mock.calls.map(([tag]) => tag)
        expect(tags).toEqual(expect.arrayContaining(['posts', 'artposts']))
    })

    it('answers 409 with the reason when the slug is taken', async () => {
        mocks.updatePost.mockRejectedValue(
            new ContentConflictError(
                'Another post already uses the address /w/fresh'
            )
        )
        const response = await put(body)
        expect(response.status).toBe(409)
        expect(await response.json()).toEqual({
            error: 'Another post already uses the address /w/fresh',
        })
        expect(mocks.revalidatePath).not.toHaveBeenCalled()
    })
})
