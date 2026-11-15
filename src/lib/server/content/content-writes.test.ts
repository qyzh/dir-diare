import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import { createPost, updatePost } from './posts'
import { createArtPost, updateArtPost } from './art-posts'
import { createSong, updateSong } from './songs'
import { createNote, updateNote } from './notes'
import { createTag } from './tags'
import { ContentValidationError } from '../../shared/content-validation'

const db = vi.hoisted(() => ({
    findOne: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    collection: vi.fn(),
}))
vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection: db.collection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-27T08:00:00Z'))
    db.collection.mockReturnValue({
        findOne: db.findOne,
        insertOne: db.insert,
        findOneAndUpdate: db.update,
    })
    db.findOne.mockResolvedValue(null)
    db.insert.mockResolvedValue({ insertedId: new ObjectId() })
    db.update.mockResolvedValue({ _id: new ObjectId() })
})
afterEach(() => vi.useRealTimers())

describe('Content-owned write rules', () => {
    it('owns journal defaults and strips fields outside the write interface', async () => {
        const post = await createPost({
            title: 'Hello world',
            content: '  Keep MDX whitespace\n',
            author: 'forged',
            kudos: 999,
            extra: true,
        })
        expect(post).toMatchObject({
            slug: 'hello-world',
            status: 'draft',
            author: 'qyzh',
            tags: [],
            summary: '',
            publishedAt: '2026-10-27T08:00:00.000Z',
            updatedAt: '2026-10-27T08:00:00.000Z',
        })
        const stored = db.insert.mock.calls[0][0]
        expect(stored.content).toBe('  Keep MDX whitespace\n')
        expect(stored).not.toHaveProperty('kudos')
        expect(stored).not.toHaveProperty('extra')
    })

    it('makes a new Post address with the shared slug rule', async () => {
        const post = await createPost({ title: 'Hello, World!', content: 'x' })
        expect(post.slug).toBe('hello-world')
    })

    it('gives a title with no letters or digits a dated address', async () => {
        const post = await createPost({ title: '🌙 ✨', content: 'x' })
        expect(post.slug).toBe('post-20261027-080000')
    })

    it('puts an explicit Post slug through the shared slug rule', async () => {
        const post = await createPost({
            title: 'Anything',
            slug: 'My,Own',
            content: 'x',
        })
        expect(post.slug).toBe('my-own')
    })

    it('preserves a journal status transition and explicit citation clearing', async () => {
        await updatePost('fixed-slug', {
            title: 'Updated',
            content: 'Text',
            status: 'published',
            author: 'forged',
            slug: 'fixed-slug',
            kudos: 999,
            publishedAt: '2025-12-31T23:00:00.000Z',
            updatedAt: '2026-01-02T03:04:00.000Z',
            _id: 'forged',
            citation: null,
        })
        const [filter, update] = db.update.mock.calls[0]
        expect(filter).toEqual({ slug: 'fixed-slug' })
        expect(update.$set).toMatchObject({
            status: 'published',
            author: 'qyzh',
            citation: null,
            publishedAt: '2025-12-31T23:00:00.000Z',
            updatedAt: '2026-01-02T03:04:00.000Z',
        })
        for (const key of ['slug', '_id', 'kudos'])
            expect(update.$set).not.toHaveProperty(key)
    })

    it('allows supported art fields and partial edits that auto-stamp updatedAt', async () => {
        await createArtPost({
            title: 'Work',
            content: 'Art',
            slug: 'work',
            image: '/api/images/image-id',
            tags: [' art ', 'art'],
            author: 'forged',
        })
        expect(db.insert.mock.calls[0][0]).toMatchObject({
            slug: 'work',
            author: 'qyzh',
            image: '/api/images/image-id',
            tags: ['art'],
        })
        await updateArtPost('work', {
            slug: 'new-work',
            image: '',
            unknown: 'ignored',
        })
        expect(db.update.mock.calls[0][1].$set).toEqual({
            slug: 'new-work',
            image: '',
            author: 'qyzh',
            updatedAt: '2026-10-27T08:00:00.000Z',
        })
    })

    it('stores trimmed project links and clears them with empty text', async () => {
        await createArtPost({
            title: 'Work',
            content: 'Art',
            slug: 'work',
            liveUrl: ' https://work.example.com/app ',
            repoUrl: 'http://git.example.com/work',
        })
        expect(db.insert.mock.calls[0][0]).toMatchObject({
            liveUrl: 'https://work.example.com/app',
            repoUrl: 'http://git.example.com/work',
        })
        await updateArtPost('work', { liveUrl: '', repoUrl: '  ' })
        expect(db.update.mock.calls[0][1].$set).toMatchObject({
            liveUrl: '',
            repoUrl: '',
        })
    })

    it('keeps quote attribution editable and defaults missing dates', async () => {
        await createNote({
            note: 'A note',
            author: 'Attributed writer',
            source: 'Book',
        })
        expect(db.insert.mock.calls[0][0]).toEqual({
            note: 'A note',
            author: 'Attributed writer',
            source: 'Book',
            date: '2026-10-27T08:00:00.000Z',
        })
        await updateNote(String(new ObjectId()), {
            author: '',
            source: '',
            _id: 'forged',
        })
        expect(db.update.mock.calls[0][1].$set).toEqual({
            author: '',
            source: '',
        })
    })

    it('accepts songs with blank optional fields, date-only values and partial edits', async () => {
        await createSong({
            title: 'Title',
            singer: 'Singer',
            lyric: '',
            cover: '',
            date: '2024-02-29',
        })
        expect(db.insert.mock.calls[0][0]).toMatchObject({
            date: '2024-02-29',
            lyric: '',
            cover: '',
        })
        await updateSong(String(new ObjectId()), {
            lyric: 'New text',
            unexpected: true,
        })
        expect(db.update.mock.calls[0][1].$set).toEqual({ lyric: 'New text' })
    })

    it('validates and normalizes tag fields in the tag module', async () => {
        await createTag('  Reading  ', '  Books  ', ' BookIcon ')
        expect(db.insert.mock.calls[0][0]).toMatchObject({
            name: 'Reading',
            slug: 'reading',
            description: 'Books',
            icon: 'BookIcon',
        })
    })

    it.each([
        ['null', () => createPost(null)],
        ['array', () => createSong([])],
        ['non-text title', () => createPost({ title: 123, content: 'Text' })],
        ['blank content', () => createPost({ title: 'Title', content: '   ' })],
        [
            'invalid status',
            () =>
                createPost({
                    title: 'Title',
                    content: 'Text',
                    status: 'public',
                }),
        ],
        [
            'invalid tags',
            () =>
                createPost({
                    title: 'Title',
                    content: 'Text',
                    tags: ['tag', 123],
                }),
        ],
        [
            'invalid citation',
            () =>
                createPost({
                    title: 'Title',
                    content: 'Text',
                    citation: { title: 123 },
                }),
        ],
        [
            'missing art slug',
            () => createArtPost({ title: 'Work', content: 'Art' }),
        ],
        [
            'path in slug',
            () =>
                createArtPost({
                    title: 'Work',
                    content: 'Art',
                    slug: '../other',
                }),
        ],
        ['missing singer', () => createSong({ title: 'Title' })],
        ['blank note', () => createNote({ note: '' })],
        [
            'impossible date',
            () => createNote({ note: 'Note', date: '2026-02-30' }),
        ],
        [
            'invalid date type',
            () => createSong({ title: 'Title', singer: 'Singer', date: 123 }),
        ],
        ['non-text tag', () => createTag(123)],
        [
            'invalid post publishedAt',
            () =>
                updatePost('slug', {
                    title: 'T',
                    content: 'C',
                    publishedAt: 'forged',
                }),
        ],
        [
            'invalid post updatedAt',
            () =>
                updatePost('slug', {
                    title: 'T',
                    content: 'C',
                    updatedAt: 'forged',
                }),
        ],
        [
            'invalid art updatedAt',
            () => updateArtPost('slug', { updatedAt: 'forged' }),
        ],
        [
            'javascript project link',
            () => updateArtPost('slug', { liveUrl: 'javascript:alert(1)' }),
        ],
        [
            'non-http project link',
            () => updateArtPost('slug', { repoUrl: 'ftp://files.example.com' }),
        ],
        [
            'project link without a scheme',
            () => updateArtPost('slug', { liveUrl: 'example.com/app' }),
        ],
        ['non-text project link', () => updateArtPost('slug', { repoUrl: 42 })],
    ] as const)(
        'rejects %s before reaching the Mongo adapter',
        async (_label, write) => {
            await expect(write()).rejects.toBeInstanceOf(ContentValidationError)
            expect(db.collection).not.toHaveBeenCalled()
        }
    )
})
