import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import {
    getAllPublishedPosts,
    listPostPageSlugs,
    postPageExists,
    getPublishedPost,
    getVisiblePost,
    getVisiblePosts,
    getRelatedPosts,
} from './posts'
import { documentToObject, updateDocumentByField } from '../storage/db-helpers'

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
        distinct: vi.fn(),
    }
    return { cursor, collection, getCollection: vi.fn(() => collection) }
})

vi.mock('../storage/mongodb', () => ({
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
        const admin = { isAdmin: true }
        db.collection.findOne.mockResolvedValueOnce({ _id, slug: 'hello' })
        expect(await getVisiblePost('hello', admin)).toEqual({
            _id: String(_id),
            slug: 'hello',
        })
        expect(db.collection.findOne).toHaveBeenCalledWith({ slug: 'hello' })
        expect(await getVisiblePost('missing', admin)).toBeNull()
        expect(documentToObject({ _id, title: 'Hello' })).toEqual({
            _id: String(_id),
            title: 'Hello',
        })
    })

    it('shows a draft Post to an admin viewer only', async () => {
        const draft = { _id: new ObjectId(), slug: 'wip', status: 'draft' }
        db.collection.findOne.mockResolvedValue(draft)
        expect(await getVisiblePost('wip', { isAdmin: false })).toBeNull()
        expect(await getVisiblePost('wip', { isAdmin: true })).toMatchObject({
            slug: 'wip',
            status: 'draft',
        })
        const published = { ...draft, status: 'published' }
        db.collection.findOne.mockResolvedValue(published)
        expect(await getVisiblePost('wip', { isAdmin: false })).toMatchObject({
            slug: 'wip',
        })
    })

    it('lists drafts for an admin viewer and published Posts for everyone else', async () => {
        await getVisiblePosts({ isAdmin: false })
        expect(db.collection.find).toHaveBeenLastCalledWith({
            status: 'published',
        })
        await getVisiblePosts({ isAdmin: true })
        expect(db.collection.find).toHaveBeenLastCalledWith({})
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

describe('Published Post page read', () => {
    it('returns a published Post and null for a draft or a missing slug', async () => {
        const published = {
            _id: new ObjectId(),
            slug: 'hello',
            status: 'published',
        }
        db.collection.findOne.mockResolvedValueOnce(published)
        expect(await getPublishedPost('hello')).toMatchObject({
            slug: 'hello',
            status: 'published',
        })
        db.collection.findOne.mockResolvedValueOnce({
            _id: new ObjectId(),
            slug: 'wip',
            status: 'draft',
        })
        expect(await getPublishedPost('wip')).toBeNull()
        expect(await getPublishedPost('missing')).toBeNull()
    })
})

describe('Post page existence', () => {
    it('exists for any stored slug, draft or published', async () => {
        expect(await postPageExists('missing')).toBe(false)
        db.collection.findOne.mockResolvedValueOnce({ _id: new ObjectId() })
        expect(await postPageExists('draft-or-not')).toBe(true)
        expect(db.getCollection).toHaveBeenCalledWith('dirpost')
        expect(db.collection.findOne).toHaveBeenLastCalledWith(
            { slug: 'draft-or-not' },
            { projection: { _id: 1 } }
        )
    })

    it('lists every published slug in one query and drops non-strings', async () => {
        db.collection.distinct.mockResolvedValueOnce(['hello', 'again', null])
        expect(await listPostPageSlugs()).toEqual(['hello', 'again'])
        expect(db.getCollection).toHaveBeenCalledWith('dirpost')
        expect(db.collection.distinct).toHaveBeenCalledWith('slug', {
            status: 'published',
        })
    })
})
