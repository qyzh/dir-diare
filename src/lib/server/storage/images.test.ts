import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Readable, Writable } from 'node:stream'
import { MongoRuntimeError, ObjectId } from 'mongodb'
import { NextRequest } from 'next/server'
import sharp from 'sharp'
import { DELETE, GET } from '@/app/api/images/[id]/route'
import { POST } from '@/app/api/images/route'
import { deleteImage, getImageMeta } from './images'

const storage = vi.hoisted(() => ({
    delete: vi.fn(),
    getDb: vi.fn(),
    auth: vi.fn(),
    upload: vi.fn(),
    download: vi.fn(),
    write: vi.fn(),
    revalidateTag: vi.fn(),
}))
vi.mock('next/cache', () => ({
    unstable_cache: (fn: unknown) => fn,
    revalidateTag: storage.revalidateTag,
}))
vi.mock('./db-helpers', () => ({ getDb: storage.getDb }))
vi.mock('mongodb', async (importOriginal) => ({
    ...(await importOriginal<typeof import('mongodb')>()),
    GridFSBucket: class {
        delete = storage.delete
        openUploadStream = storage.upload
        openDownloadStream = storage.download
    },
}))
vi.mock('@/lib/server/http/api-helpers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/server/http/api-helpers')>()),
    checkAuth: storage.auth,
}))

beforeEach(() => {
    vi.clearAllMocks()
    storage.getDb.mockResolvedValue({})
    storage.delete.mockResolvedValue(undefined)
    storage.auth.mockResolvedValue({ authorized: true })
    storage.upload.mockImplementation(() =>
        Object.assign(
            new Writable({
                write(chunk, _encoding, callback) {
                    storage.write(chunk)
                    callback()
                },
            }),
            { id: new ObjectId() }
        )
    )
})

function uploadRequest(
    buffer: Buffer,
    type = 'image/png',
    filename = 'art.png'
) {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(buffer)], { type }), filename)
    return new NextRequest('https://example.test/api/images', {
        method: 'POST',
        body: form,
    })
}

it('returns 400 for invalid images before touching storage', async () => {
    const response = await POST(uploadRequest(Buffer.from('fake PNG')))
    expect(response?.status).toBe(400)
    expect(await response!.json()).toHaveProperty('error')
    expect(storage.getDb).not.toHaveBeenCalled()
    expect(storage.upload).not.toHaveBeenCalled()
})

it('stores optimized bytes and returns matching file metadata', async () => {
    const png = await sharp({
        create: {
            width: 128,
            height: 128,
            channels: 4,
            background: '#ff000080',
        },
    })
        .png()
        .toBuffer()
    const response = await POST(uploadRequest(png))
    expect(response?.status).toBe(201)
    const payload = await response!.json()
    const stored = storage.write.mock.calls[0][0] as Buffer
    expect(payload.filename).toBe('art.webp')
    expect(payload.contentType).toBe('image/webp')
    expect(payload.size).toBe(stored.length)
    expect(stored.length).toBeLessThan(png.length)
    expect(storage.upload).toHaveBeenCalledWith('art.webp', {
        metadata: {
            contentType: 'image/webp',
            width: 128,
            height: 128,
            blurDataURL: expect.stringMatching(/^data:image\/webp;base64,/),
        },
    })
    expect(storage.revalidateTag).toHaveBeenCalledWith('images', { expire: 0 })
    expect(payload.url).toBe(`/api/images/${payload.id}`)
})

it('preserves upload authentication and storage failure outcomes', async () => {
    storage.auth.mockResolvedValueOnce({
        authorized: false,
        response: new Response('Unauthorized', { status: 401 }),
    })
    expect((await POST(uploadRequest(Buffer.from('fake'))))?.status).toBe(401)
    expect(storage.getDb).not.toHaveBeenCalled()
    const png = await sharp({
        create: { width: 8, height: 8, channels: 3, background: 'red' },
    })
        .png()
        .toBuffer()
    storage.getDb.mockRejectedValueOnce(new Error('Storage unavailable'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        expect((await POST(uploadRequest(png)))?.status).toBe(500)
    } finally {
        log.mockRestore()
    }
})

it('returns false only for the GridFS missing-file outcome', async () => {
    const id = new ObjectId()
    storage.delete.mockRejectedValue(
        new MongoRuntimeError(`File not found for id ${id}`)
    )
    expect(await deleteImage(id)).toBe(false)
})

it('preserves storage failures and successful deletions', async () => {
    const id = new ObjectId()
    expect(await deleteImage(id)).toBe(true)
    const failure = new Error('Storage unavailable')
    storage.delete.mockRejectedValue(failure)
    await expect(deleteImage(id)).rejects.toBe(failure)
})

it('keeps missing, storage failure, invalid id and unauthorized outcomes distinct through the route interface', async () => {
    const id = new ObjectId()
    const request = new NextRequest(`https://example.test/api/images/${id}`, {
        method: 'DELETE',
    })
    const params = { params: Promise.resolve({ id: String(id) }) }
    storage.delete.mockRejectedValueOnce(
        new MongoRuntimeError(`File not found for id ${id}`)
    )
    expect((await DELETE(request, params))?.status).toBe(404)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        storage.delete.mockRejectedValueOnce(new Error('Storage unavailable'))
        expect((await DELETE(request, params))?.status).toBe(500)
    } finally {
        log.mockRestore()
    }
    expect(
        (await DELETE(request, { params: Promise.resolve({ id: 'invalid' }) }))
            ?.status
    ).toBe(400)
    storage.delete.mockClear()
    storage.auth.mockResolvedValue({
        authorized: false,
        response: new Response('Unauthorized', { status: 401 }),
    })
    expect((await DELETE(request, params))?.status).toBe(401)
    expect(storage.delete).not.toHaveBeenCalled()
})

const GOOD_ID = String(new ObjectId())

it.each([
    ['an empty file', new Blob([]), 'image/png', 'art.png', 'cannot be empty'],
    [
        'an oversized file',
        new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]),
        'image/png',
        'art.png',
        '5MB',
    ],
    [
        'an unsupported type',
        new Blob(['x']),
        'application/pdf',
        'doc.pdf',
        'Allowed: image/jpeg, image/png, image/webp, image/gif',
    ],
])(
    'rejects %s with one 400 before storage',
    async (_name, blob, type, name, message) => {
        const form = new FormData()
        form.append('file', new Blob([blob], { type }), name)
        const response = await POST(
            new NextRequest('https://example.test/api/images', {
                method: 'POST',
                body: form,
            })
        )
        expect(response?.status).toBe(400)
        expect((await response!.json()).error).toContain(message)
        expect(storage.getDb).not.toHaveBeenCalled()
    }
)

it('requires a file entry named "file"', async () => {
    const form = new FormData()
    form.append('file', 'not a file')
    const response = await POST(
        new NextRequest('https://example.test/api/images', {
            method: 'POST',
            body: form,
        })
    )
    expect(response?.status).toBe(400)
    expect((await response!.json()).error).toContain('"file" field')
})

it('answers a successful delete with 204 and no body', async () => {
    const response = await DELETE(
        new NextRequest(`https://example.test/api/images/${GOOD_ID}`, {
            method: 'DELETE',
        }),
        { params: Promise.resolve({ id: GOOD_ID }) }
    )
    expect(response?.status).toBe(204)
    expect(await response!.text()).toBe('')
    expect(storage.revalidateTag).toHaveBeenCalledWith('images', { expire: 0 })
})

it('serves a stored image with the metadata content type and nosniff', async () => {
    const findOne = vi.fn().mockResolvedValue({
        _id: new ObjectId(GOOD_ID),
        length: 3,
        metadata: { contentType: 'image/webp' },
    })
    storage.getDb.mockResolvedValue({ collection: () => ({ findOne }) })
    storage.download.mockReturnValue(Readable.from([Buffer.from('abc')]))
    const response = await GET(
        new NextRequest(`https://example.test/api/images/${GOOD_ID}`),
        { params: Promise.resolve({ id: GOOD_ID }) }
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/webp')
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(response.headers.get('Content-Length')).toBe('3')
    expect(await response.text()).toBe('abc')
})

it('returns 404 when the stored image is missing and 400 for a bad id', async () => {
    storage.getDb.mockResolvedValue({
        collection: () => ({ findOne: vi.fn().mockResolvedValue(null) }),
    })
    const request = new NextRequest(
        `https://example.test/api/images/${GOOD_ID}`
    )
    expect(
        (await GET(request, { params: Promise.resolve({ id: GOOD_ID }) }))
            .status
    ).toBe(404)
    expect(
        (await GET(request, { params: Promise.resolve({ id: 'nope' }) })).status
    ).toBe(400)
})

async function stubStoredFile(bytes: Buffer, contentType: string) {
    const findOne = vi.fn().mockResolvedValue({
        _id: new ObjectId(GOOD_ID),
        length: bytes.length,
        metadata: { contentType },
    })
    storage.getDb.mockResolvedValue({ collection: () => ({ findOne }) })
    storage.download.mockImplementation(() => Readable.from([bytes]))
}

const getAt = (query: string) =>
    GET(new NextRequest(`https://example.test/api/images/${GOOD_ID}${query}`), {
        params: Promise.resolve({ id: GOOD_ID }),
    })

it('rejects widths outside the allowed list with 400', async () => {
    expect((await getAt('?w=123')).status).toBe(400)
    expect((await getAt('?w=abc')).status).toBe(400)
    expect(storage.getDb).not.toHaveBeenCalled()
})

it('resizes to webp for an allowed width and ignores other params', async () => {
    const png = await sharp({
        create: { width: 800, height: 400, channels: 3, background: 'red' },
    })
        .png()
        .toBuffer()
    await stubStoredFile(png, 'image/png')
    const response = await getAt('?w=384&q=1&x=2')
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/webp')
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(response.headers.get('Cache-Control')).toBe(
        'public, max-age=31536000, immutable'
    )
    const body = Buffer.from(await response.arrayBuffer())
    expect(response.headers.get('Content-Length')).toBe(String(body.length))
    expect((await sharp(body).metadata()).width).toBe(384)
})

it('does not enlarge small images and returns gifs untouched', async () => {
    const small = await sharp({
        create: { width: 100, height: 50, channels: 3, background: 'blue' },
    })
        .png()
        .toBuffer()
    await stubStoredFile(small, 'image/png')
    const body = Buffer.from(await (await getAt('?w=640')).arrayBuffer())
    expect((await sharp(body).metadata()).width).toBe(100)

    const gif = await sharp({
        create: { width: 100, height: 50, channels: 3, background: 'blue' },
    })
        .gif()
        .toBuffer()
    await stubStoredFile(gif, 'image/gif')
    const response = await getAt('?w=64')
    expect(response.headers.get('Content-Type')).toBe('image/gif')
    expect(Buffer.from(await response.arrayBuffer()).equals(gif)).toBe(true)
})

it('returns 404 for a resize of a missing image', async () => {
    storage.getDb.mockResolvedValue({
        collection: () => ({ findOne: vi.fn().mockResolvedValue(null) }),
    })
    expect((await getAt('?w=64')).status).toBe(404)
})

describe('getImageMeta', () => {
    const stubFile = (file: unknown) =>
        storage.getDb.mockResolvedValue({
            collection: () => ({ findOne: vi.fn().mockResolvedValue(file) }),
        })

    it('returns size and blur placeholder when stored', async () => {
        stubFile({
            _id: new ObjectId(GOOD_ID),
            metadata: { width: 40, height: 30, blurDataURL: 'data:x' },
        })
        expect(await getImageMeta(GOOD_ID)).toEqual({
            width: 40,
            height: 30,
            blurDataURL: 'data:x',
        })
    })

    it('returns null for old uploads, missing files and bad ids', async () => {
        stubFile({ _id: new ObjectId(GOOD_ID), metadata: { contentType: 'a' } })
        expect(await getImageMeta(GOOD_ID)).toBeNull()
        stubFile(null)
        expect(await getImageMeta(GOOD_ID)).toBeNull()
        expect(await getImageMeta('nope')).toBeNull()
    })

    it('returns null instead of throwing when storage fails', async () => {
        storage.getDb.mockRejectedValue(new Error('down'))
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})
        try {
            expect(await getImageMeta(GOOD_ID)).toBeNull()
        } finally {
            log.mockRestore()
        }
    })
})
