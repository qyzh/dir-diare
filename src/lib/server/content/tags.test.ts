import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import {
    createTag,
    deleteTag,
    getTagPage,
    getTagsWithPublishedPosts,
    listTagPageSlugs,
    updateTag,
} from './tags'
import { ContentConflictError } from '../../shared/content-validation'

const db = vi.hoisted(() => ({
    tagFindOne: vi.fn(),
    tagUpdate: vi.fn(),
    tagInsert: vi.fn(),
    tagDelete: vi.fn(),
    postCount: vi.fn(),
    postRename: vi.fn(),
    postFindOne: vi.fn(),
    postList: vi.fn(),
    postDistinct: vi.fn(),
    tagList: vi.fn(),
    collection: vi.fn(),
}))
vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.collection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

const id = new ObjectId()
const stored = (name: string, slug: string, _id = id) => ({
    _id,
    name,
    slug,
    createdAt: 'then',
})

beforeEach(() => {
    vi.clearAllMocks()
    db.collection.mockImplementation((name: string) =>
        name === 'dirpost'
            ? {
                  countDocuments: db.postCount,
                  updateMany: db.postRename,
                  findOne: db.postFindOne,
                  find: (filter: unknown) => ({
                      sort: () => ({ toArray: () => db.postList(filter) }),
                  }),
                  distinct: db.postDistinct,
              }
            : {
                  findOne: db.tagFindOne,
                  findOneAndUpdate: db.tagUpdate,
                  insertOne: db.tagInsert,
                  deleteOne: db.tagDelete,
                  find: () => ({ sort: () => ({ toArray: db.tagList }) }),
              }
    )
    db.tagFindOne.mockResolvedValue(null)
    db.tagInsert.mockResolvedValue({ insertedId: new ObjectId() })
    db.tagUpdate.mockResolvedValue(stored('Reading', 'reading'))
    db.tagDelete.mockResolvedValue({ deletedCount: 1 })
    db.postCount.mockResolvedValue(0)
    db.postRename.mockResolvedValue({})
    db.postFindOne.mockResolvedValue(null)
})

describe('Tag identity: name and slug', () => {
    it('refuses a new Tag whose slug another Tag already owns', async () => {
        db.tagFindOne.mockResolvedValue(
            stored('reading', 'reading', new ObjectId())
        )
        await expect(createTag('Reading')).rejects.toBeInstanceOf(
            ContentConflictError
        )
        expect(db.tagInsert).not.toHaveBeenCalled()
    })

    it('rewrites the name on every Post before the Tag document changes', async () => {
        db.tagFindOne
            .mockResolvedValueOnce(stored('Books', 'books'))
            .mockResolvedValueOnce(null)
        const order: string[] = []
        db.postRename.mockImplementation(async () => void order.push('posts'))
        db.tagUpdate.mockImplementation(async () => {
            order.push('tag')
            return stored('Reading', 'reading')
        })
        await updateTag(String(id), 'Reading')
        expect(order).toEqual(['posts', 'tag'])
        const [filter, pipeline] = db.postRename.mock.calls[0]
        expect(filter).toEqual({ tags: 'Books' })
        expect(JSON.stringify(pipeline)).toContain('"Reading"')
    })

    it('leaves Posts alone when only the description or icon changes', async () => {
        db.tagFindOne
            .mockResolvedValueOnce(stored('Books', 'books'))
            .mockResolvedValueOnce(stored('Books', 'books'))
        await updateTag(String(id), 'Books', 'New text', 'Icon')
        expect(db.postRename).not.toHaveBeenCalled()
        expect(db.tagUpdate).toHaveBeenCalledOnce()
    })

    it('refuses a rename onto another Tag slug without touching Posts', async () => {
        db.tagFindOne
            .mockResolvedValueOnce(stored('Books', 'books'))
            .mockResolvedValueOnce(stored('Reading', 'reading', new ObjectId()))
        await expect(updateTag(String(id), 'Reading')).rejects.toBeInstanceOf(
            ContentConflictError
        )
        expect(db.postRename).not.toHaveBeenCalled()
        expect(db.tagUpdate).not.toHaveBeenCalled()
    })

    it('returns null for a Tag that does not exist', async () => {
        expect(await updateTag(String(id), 'Anything')).toBeNull()
        expect(await deleteTag(String(id))).toBe(false)
        expect(db.postRename).not.toHaveBeenCalled()
    })
})

describe('Tag page addresses', () => {
    it('lists the slugs of Tags a published Post carries', async () => {
        db.tagList.mockResolvedValue([
            stored('Books', 'books'),
            stored('Empty', 'empty', new ObjectId()),
        ])
        db.postDistinct.mockResolvedValue(['Books', 'Unknown'])
        expect(await listTagPageSlugs()).toEqual(['books'])
        expect(db.postDistinct).toHaveBeenCalledWith('tags', {
            status: 'published',
        })
    })

    it('lists nothing while no published Post carries a Tag', async () => {
        db.tagList.mockResolvedValue([stored('Books', 'books')])
        db.postDistinct.mockResolvedValue([])
        expect(await listTagPageSlugs()).toEqual([])
    })
})

describe('Tag pages and their Posts', () => {
    it('lists only Tags a published Post carries', async () => {
        db.tagList.mockResolvedValue([
            stored('Books', 'books'),
            stored('Empty', 'empty', new ObjectId()),
        ])
        db.postDistinct.mockResolvedValue(['Books', 'Unknown'])
        const tags = await getTagsWithPublishedPosts()
        expect(tags.map((t) => t.slug)).toEqual(['books'])
        expect(db.postDistinct).toHaveBeenCalledWith('tags', {
            status: 'published',
        })
    })

    it('loads a Tag page by slug with its published Posts by name', async () => {
        db.tagFindOne.mockResolvedValue(stored('Books', 'books'))
        db.postList.mockResolvedValue([{ _id: new ObjectId(), title: 'One' }])
        const page = await getTagPage('books')
        expect(page?.tag.name).toBe('Books')
        expect(page?.posts).toHaveLength(1)
        expect(db.postList).toHaveBeenCalledWith({
            status: 'published',
            tags: 'Books',
        })
    })

    it('has no page for an unknown Tag or one without published Posts', async () => {
        expect(await getTagPage('missing')).toBeNull()
        db.tagFindOne.mockResolvedValue(stored('Empty', 'empty'))
        db.postList.mockResolvedValue([])
        expect(await getTagPage('empty')).toBeNull()
    })
})

describe('Deleting a Tag', () => {
    it('is blocked, with the count, while any Post still carries it', async () => {
        db.tagFindOne.mockResolvedValue(stored('Books', 'books'))
        db.postCount.mockResolvedValue(2)
        await expect(deleteTag(String(id))).rejects.toThrow(
            'Tag "Books" is used by 2 posts. Remove it from them first.'
        )
        expect(db.postCount).toHaveBeenCalledWith({ tags: 'Books' })
        expect(db.tagDelete).not.toHaveBeenCalled()
    })

    it('uses the singular for one Post and deletes once none carry it', async () => {
        db.tagFindOne.mockResolvedValue(stored('Books', 'books'))
        db.postCount.mockResolvedValueOnce(1)
        await expect(deleteTag(String(id))).rejects.toThrow('used by 1 post.')
        expect(await deleteTag(String(id))).toBe(true)
        expect(db.tagDelete).toHaveBeenCalledOnce()
    })
})
