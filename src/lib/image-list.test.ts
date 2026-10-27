import { afterEach, expect, it, vi } from 'vitest'
import { loadImageList } from './image-list'

afterEach(() => vi.unstubAllGlobals())

it('normalizes one image list for the manager and editor picker', async () => {
    const id = '507f1f77bcf86cd799439011'
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(Response.json({ images: [{ id }] }))
    )
    expect(await loadImageList()).toEqual([
        {
            id,
            url: `/api/images/${id}`,
            filename: `image-${id}`,
            contentType: '',
            size: 0,
            uploadDate: '',
        },
    ])
})

it('accepts a genuine empty list', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(Response.json({ images: [] }))
    )
    expect(await loadImageList()).toEqual([])
})

it.each([401, 500])(
    'rejects HTTP %s instead of reporting an empty list',
    async (status) => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValue(
                    new Response('{"error":"Failed"}', { status })
                )
        )
        await expect(loadImageList()).rejects.toThrow('Failed to load images')
    }
)

it.each([
    null,
    {},
    { images: {} },
    { images: [null] },
    { images: [{ id: '../bad' }] },
])('rejects a malformed listing: %j', async (payload) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(payload)))
    await expect(loadImageList()).rejects.toThrow('Invalid image list')
})

it('preserves network failures for the caller to display', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')))
    await expect(loadImageList()).rejects.toThrow('Offline')
})
