import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import { artPostPageExists } from './art-posts'

const db = vi.hoisted(() => {
    const collection = { findOne: vi.fn() }
    return { collection, getCollection: vi.fn(() => collection) }
})

vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.getCollection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

beforeEach(() => {
    vi.clearAllMocks()
    db.collection.findOne.mockResolvedValue(null)
})

describe('Project page existence', () => {
    it('exists only for a stored slug', async () => {
        expect(await artPostPageExists('missing')).toBe(false)
        db.collection.findOne.mockResolvedValueOnce({ _id: new ObjectId() })
        expect(await artPostPageExists('ukbook')).toBe(true)
        expect(db.getCollection).toHaveBeenCalledWith('dirart')
        expect(db.collection.findOne).toHaveBeenLastCalledWith(
            { slug: 'ukbook' },
            { projection: { _id: 1 } }
        )
    })
})
