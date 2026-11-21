import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listArtPostPageSlugs } from './art-posts'

const db = vi.hoisted(() => {
    const collection = { distinct: vi.fn() }
    return { collection, getCollection: vi.fn(() => collection) }
})

vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.getCollection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

beforeEach(() => {
    vi.clearAllMocks()
    db.collection.distinct.mockResolvedValue([])
})

describe('Project page addresses', () => {
    it('lists every stored slug in one query', async () => {
        db.collection.distinct.mockResolvedValueOnce(['ukbook', null, 'kiln'])
        expect(await listArtPostPageSlugs()).toEqual(['ukbook', 'kiln'])
        expect(db.getCollection).toHaveBeenCalledWith('dirart')
        expect(db.collection.distinct).toHaveBeenCalledWith('slug')
    })
})
