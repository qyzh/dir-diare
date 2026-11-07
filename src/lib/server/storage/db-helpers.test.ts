import { beforeEach, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import {
    deleteDocumentByField,
    getDocumentByField,
    updateDocumentByField,
} from './db-helpers'

const db = vi.hoisted(() => ({
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    deleteOne: vi.fn(),
}))
vi.mock('./mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: () => db }) }),
}))

const hex = String(new ObjectId())

beforeEach(() => {
    vi.clearAllMocks()
    db.findOne.mockResolvedValue(null)
    db.findOneAndUpdate.mockResolvedValue(null)
    db.deleteOne.mockResolvedValue({ deletedCount: 1 })
})

it('casts a string _id to an ObjectId for get, update and delete alike', async () => {
    await getDocumentByField('c', '_id', hex)
    await updateDocumentByField('c', '_id', hex, {})
    await deleteDocumentByField('c', '_id', hex)
    for (const filter of [
        db.findOne.mock.calls[0][0],
        db.findOneAndUpdate.mock.calls[0][0],
        db.deleteOne.mock.calls[0][0],
    ]) {
        expect(filter._id).toBeInstanceOf(ObjectId)
        expect(String(filter._id)).toBe(hex)
    }
})

it('matches other fields as given, without casting', async () => {
    await getDocumentByField('c', 'slug', hex)
    await deleteDocumentByField('c', 'slug', hex)
    expect(db.findOne).toHaveBeenCalledWith({ slug: hex })
    expect(db.deleteOne).toHaveBeenCalledWith({ slug: hex })
})

it('never writes _id on update and only stamps updatedAt when asked', async () => {
    await updateDocumentByField('c', 'slug', 'a', {
        _id: 'forged',
        x: 1,
    } as never)
    expect(db.findOneAndUpdate.mock.calls[0][1]).toEqual({ $set: { x: 1 } })
    await updateDocumentByField('c', 'slug', 'a', { x: 1 } as never, true)
    expect(db.findOneAndUpdate.mock.calls[1][1].$set).toMatchObject({
        x: 1,
        updatedAt: expect.any(String),
    })
    await updateDocumentByField(
        'c',
        'slug',
        'a',
        { x: 1, updatedAt: '2026-01-02T03:04:00.000Z' } as never,
        true
    )
    expect(db.findOneAndUpdate.mock.calls[2][1].$set.updatedAt).toBe(
        '2026-01-02T03:04:00.000Z'
    )
})
