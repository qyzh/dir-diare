import { afterEach, expect, it, vi } from 'vitest'
import {
    artPostsApi,
    deleteImage,
    postsApi,
    tagsApi,
    uploadImageFile,
} from './admin-api'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
afterEach(() => fetchMock.mockReset())

it('sends JSON writes to the item URL with the right method', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await postsApi.update('hello world', { title: 'T' })
    await postsApi.create({ title: 'T' })
    await postsApi.remove('a/b')
    expect(fetchMock.mock.calls).toEqual([
        [
            '/api/posts/hello%20world',
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: '{"title":"T"}',
            },
        ],
        [
            '/api/posts',
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: '{"title":"T"}',
            },
        ],
        ['/api/posts/a%2Fb', { method: 'DELETE' }],
    ])
})

it('surfaces the server validation message instead of a fixed string', async () => {
    fetchMock.mockResolvedValue(
        Response.json(
            { error: 'status must be draft or published' },
            { status: 400 }
        )
    )
    await expect(postsApi.create({})).rejects.toThrow(
        'status must be draft or published'
    )
})

it.each([
    ['a non-JSON body', new Response('Bad gateway', { status: 502 })],
    ['a JSON body without error', Response.json({}, { status: 500 })],
    ['an empty error', Response.json({ error: '' }, { status: 500 })],
])(
    'falls back to the call-specific message for %s',
    async (_name, response) => {
        fetchMock.mockResolvedValue(response)
        await expect(artPostsApi.update('x', {})).rejects.toThrow(
            'Failed to update art post'
        )
    }
)

it('lets a caller supply its own failure wording', async () => {
    fetchMock.mockResolvedValue(new Response('no', { status: 500 }))
    await expect(
        postsApi.update('x', {}, 'Failed to publish post')
    ).rejects.toThrow('Failed to publish post')
})

it('reads one item and a list as typed JSON', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ slug: 'a' }))
    expect(await postsApi.get('a')).toEqual({ slug: 'a' })
    fetchMock.mockResolvedValueOnce(Response.json([{ name: 'n' }]))
    expect(await tagsApi.list()).toEqual([{ name: 'n' }])
    fetchMock.mockResolvedValueOnce(new Response('', { status: 404 }))
    await expect(postsApi.get('missing')).rejects.toThrow('Failed to load post')
})

it('uploads an image as multipart form data and returns the stored image', async () => {
    const stored = { id: '1', url: '/api/images/1' }
    fetchMock.mockResolvedValue(Response.json(stored, { status: 201 }))
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    expect(await uploadImageFile(file)).toEqual(stored)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/images')
    expect(init.method).toBe('POST')
    expect((init.body as FormData).get('file')).toBeInstanceOf(File)
})

it('reports the upload rejection reason, not a generic failure', async () => {
    fetchMock.mockResolvedValue(
        Response.json({ error: 'Image exceeds 5MB limit' }, { status: 400 })
    )
    await expect(uploadImageFile(new File(['x'], 'a.png'))).rejects.toThrow(
        'Image exceeds 5MB limit'
    )
})

it('deletes an image by id', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await deleteImage('abc')
    expect(fetchMock).toHaveBeenCalledWith('/api/images/abc', {
        method: 'DELETE',
    })
    fetchMock.mockResolvedValue(
        Response.json({ error: 'Image not found' }, { status: 404 })
    )
    await expect(deleteImage('abc')).rejects.toThrow('Image not found')
})
