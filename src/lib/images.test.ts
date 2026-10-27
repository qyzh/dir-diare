import { beforeEach, expect, it, vi } from 'vitest'
import { MongoRuntimeError, ObjectId } from 'mongodb'
import { NextRequest } from 'next/server'
import { DELETE } from '@/app/api/images/[id]/route'
import { deleteImage } from './images'

const storage = vi.hoisted(() => ({
    delete: vi.fn(),
    getDb: vi.fn(),
    auth: vi.fn(),
}))
vi.mock('./db-helpers', () => ({ getDb: storage.getDb }))
vi.mock('mongodb', async (importOriginal) => ({
    ...(await importOriginal<typeof import('mongodb')>()),
    GridFSBucket: class {
        delete = storage.delete
    },
}))
vi.mock('@/lib/api-helpers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api-helpers')>()),
    checkAuth: storage.auth,
}))

beforeEach(() => {
    vi.clearAllMocks()
    storage.getDb.mockResolvedValue({})
    storage.delete.mockResolvedValue(undefined)
    storage.auth.mockResolvedValue({ authorized: true })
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
