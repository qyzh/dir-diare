import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import { getAllPublishedPosts, getPostBySlug, getRelatedPosts } from './posts'
import { documentToObject, updateDocumentByField } from './db-helpers'

const db = vi.hoisted(() => {
    const cursor = {
        project: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        toArray: vi.fn(),
    }
    const collection = {
        find: vi.fn(() => cursor),
        findOne: vi.fn(),
        findOneAndUpdate: vi.fn(),
    }
    return { cursor, collection, getCollection: vi.fn(() => collection) }
})

vi.mock('./mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.getCollection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

beforeEach(() => {
    vi.clearAllMocks()
    db.cursor.toArray.mockResolvedValue([])
    db.collection.findOne.mockResolvedValue(null)
    db.collection.findOneAndUpdate.mockResolvedValue(null)
})

describe('Post reads through the Mongo adapter', () => {
    it('returns only published posts in publication order', async () => {
        await getAllPublishedPosts()
        expect(db.getCollection).toHaveBeenCalledWith('dirpost')
        expect(db.collection.find).toHaveBeenCalledWith({ status: 'published' })
        expect(db.cursor.sort).toHaveBeenCalledWith({ publishedAt: -1 })
    })

    it('maps stored ids and handles a missing slug', async () => {
        const _id = new ObjectId()
        db.collection.findOne.mockResolvedValueOnce({ _id, slug: 'hello' })
        expect(await getPostBySlug('hello')).toEqual({
            _id: String(_id),
            slug: 'hello',
        })
        expect(db.collection.findOne).toHaveBeenCalledWith({ slug: 'hello' })
        expect(await getPostBySlug('missing')).toBeNull()
        expect(documentToObject({ _id, title: 'Hello' })).toEqual({
            _id: String(_id),
            title: 'Hello',
        })
    })

    it('skips the adapter when related tags are absent', async () => {
        expect(await getRelatedPosts(undefined, 'current')).toEqual([])
        expect(await getRelatedPosts([], 'current')).toEqual([])
        expect(db.getCollection).not.toHaveBeenCalled()
    })

    it('excludes the current post and drafts from related results', async () => {
        await getRelatedPosts(['next'], 'current')
        expect(db.collection.find).toHaveBeenCalledWith({
            tags: { $in: ['next'] },
            slug: { $ne: 'current' },
            status: 'published',
        })
        expect(db.cursor.limit).toHaveBeenCalledWith(3)
        expect(db.cursor.project).toHaveBeenCalledWith({
            slug: 1,
            title: 1,
            summary: 1,
            publishedAt: 1,
            author: 1,
            tags: 1,
        })
    })

    it('never forwards an immutable id in an update or mutates its input', async () => {
        const patch = { _id: 'cannot-replace', title: 'Updated' }
        await updateDocumentByField('dirpost', 'slug', 'hello', patch)
        expect(db.collection.findOneAndUpdate).toHaveBeenCalledWith(
            { slug: 'hello' },
            { $set: { title: 'Updated' } },
            { returnDocument: 'after' }
        )
        expect(patch._id).toBe('cannot-replace')
    })
})
