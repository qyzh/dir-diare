import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MongoServerError } from 'mongodb'
import { readKudos, toggleKudos } from './kudos'

const db = vi.hoisted(() => ({
    published: true,
    count: 3,
    given: false,
    postUpdate: vi.fn(),
    insert: vi.fn(),
    remove: vi.fn(),
    collection: vi.fn(),
}))
vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.collection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

const reader = 'a3bb189e-8bf9-3888-9912-ace4e6543002'

beforeEach(() => {
    vi.clearAllMocks()
    db.published = true
    db.count = 3
    db.given = false
    db.insert.mockResolvedValue({})
    db.remove.mockResolvedValue({ deletedCount: 1 })
    db.collection.mockImplementation((name: string) =>
        name === 'dirpost'
            ? {
                  // The published check filters by status; the count read does not.
                  findOne: async (filter: { status?: string }) =>
                      filter.status
                          ? db.published
                              ? { _id: 1 }
                              : null
                          : { kudos: db.count },
                  updateOne: db.postUpdate,
              }
            : {
                  findOne: async () => (db.given ? { _id: 1 } : null),
                  insertOne: db.insert,
                  deleteOne: db.remove,
                  createIndex: async () => 'slug_1_clientId_1',
              }
    )
})

describe('reading kudos', () => {
    it('shows the count and whether this reader gave kudos', async () => {
        expect(await readKudos('entry', null)).toEqual({
            kudos: 3,
            sent: false,
        })
        db.given = true
        expect(await readKudos('entry', reader)).toEqual({
            kudos: 3,
            sent: true,
        })
    })

    it('has nothing for a Post that is not published', async () => {
        db.published = false
        expect(await readKudos('draft', reader)).toBeNull()
    })
})

describe('toggling kudos', () => {
    it('gives kudos and raises the count', async () => {
        expect((await toggleKudos('entry', reader))?.sent).toBe(true)
        expect(db.insert).toHaveBeenCalledWith(
            expect.objectContaining({ slug: 'entry', clientId: reader })
        )
        expect(db.postUpdate).toHaveBeenCalledWith(
            { slug: 'entry' },
            { $inc: { kudos: 1 } }
        )
    })

    it('takes kudos back and lowers the count, never below zero', async () => {
        db.given = true
        expect((await toggleKudos('entry', reader))?.sent).toBe(false)
        expect(db.remove).toHaveBeenCalledWith({
            slug: 'entry',
            clientId: reader,
        })
        expect(db.postUpdate).toHaveBeenCalledWith(
            { slug: 'entry', kudos: { $gt: 0 } },
            { $inc: { kudos: -1 } }
        )
    })

    it('leaves the count alone when a racing request already gave kudos', async () => {
        db.insert.mockRejectedValueOnce(
            new MongoServerError({ message: 'duplicate key', code: 11000 })
        )
        expect((await toggleKudos('entry', reader))?.sent).toBe(true)
        expect(db.postUpdate).not.toHaveBeenCalled()
    })

    it('leaves the count alone when there was nothing to take back', async () => {
        db.given = true
        db.remove.mockResolvedValueOnce({ deletedCount: 0 })
        expect((await toggleKudos('entry', reader))?.sent).toBe(false)
        expect(db.postUpdate).not.toHaveBeenCalled()
    })

    it('accepts no kudos for a Post that is not published', async () => {
        db.published = false
        expect(await toggleKudos('draft', reader)).toBeNull()
        expect(db.insert).not.toHaveBeenCalled()
        expect(db.remove).not.toHaveBeenCalled()
    })
})
