import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import { createPost, postKind, updatePost } from './posts'
import {
    ContentConflictError,
    ContentValidationError,
} from '../../shared/content-validation'

type Doc = Record<string, unknown> & { _id: ObjectId }

/** An in-memory stand-in for the collections a slug change touches. */
const store = vi.hoisted(() => ({
    collections: {} as Record<string, Doc[]>,
}))

function matches(doc: Doc, filter: Record<string, unknown>): boolean {
    return Object.entries(filter).every(([key, want]) => {
        if (key === '$or')
            return (want as Record<string, unknown>[]).some((f) =>
                matches(doc, f)
            )
        if (key === '_id') return String(doc._id) === String(want)
        if (want && typeof want === 'object' && '$regex' in want)
            return (
                typeof doc[key] === 'string' &&
                new RegExp(want.$regex as string).test(doc[key] as string)
            )
        return doc[key] === want
    })
}

function collection(name: string) {
    const docs = () => (store.collections[name] ??= [])
    return {
        findOne: async (filter: Record<string, unknown>) =>
            docs().find((d) => matches(d, filter)) ?? null,
        find: (filter: Record<string, unknown>) => ({
            toArray: async () => docs().filter((d) => matches(d, filter)),
        }),
        insertOne: async (doc: Record<string, unknown>) => {
            const _id = new ObjectId()
            docs().push({ ...doc, _id })
            return { insertedId: _id }
        },
        findOneAndUpdate: async (
            filter: Record<string, unknown>,
            update: { $set: Record<string, unknown> }
        ) => {
            const doc = docs().find((d) => matches(d, filter))
            if (!doc) return null
            Object.assign(doc, update.$set)
            return { ...doc }
        },
        updateOne: async (
            filter: Record<string, unknown>,
            update: { $set: Record<string, unknown> }
        ) => {
            const doc = docs().find((d) => matches(d, filter))
            if (doc) Object.assign(doc, update.$set)
        },
        updateMany: async (
            filter: Record<string, unknown>,
            update: { $set: Record<string, unknown> }
        ) => {
            for (const doc of docs().filter((d) => matches(d, filter)))
                Object.assign(doc, update.$set)
        },
        deleteMany: async (filter: Record<string, unknown>) => {
            store.collections[name] = docs().filter((d) => !matches(d, filter))
        },
    }
}

vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({ db: () => ({ collection }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))

const post = (slug: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    slug,
    title: slug,
    content: 'Text',
    status: 'published',
    ...extra,
})
const edit = (slug: unknown) => ({ title: 'Title', content: 'Text', slug })
const slugs = (name: string) =>
    (store.collections[name] ?? []).map((d) => d.slug)

beforeEach(() => {
    store.collections = {
        dirpost: [post('old', { kudos: 2 }), post('taken')],
        dirart: [],
        post_kudos: [
            { _id: new ObjectId(), slug: 'old', clientId: 'a' },
            { _id: new ObjectId(), slug: 'old', clientId: 'b' },
            { _id: new ObjectId(), slug: 'taken', clientId: 'a' },
        ],
    }
})

describe('changing a Post slug', () => {
    it('normalizes the new slug and moves the Post to it', async () => {
        const updated = await updatePost('old', edit('  Brand New!  '))
        expect(updated).toMatchObject({ slug: 'brand-new', kudos: 2 })
        expect(slugs('dirpost')).toEqual(['brand-new', 'taken'])
    })

    it('rejects a slug another Post already uses, and changes nothing', async () => {
        await expect(updatePost('old', edit('Taken'))).rejects.toThrow(
            ContentConflictError
        )
        await expect(updatePost('old', edit('taken'))).rejects.toThrow(
            'Another post already uses the address /w/taken'
        )
        expect(slugs('dirpost')).toEqual(['old', 'taken'])
        expect(slugs('post_kudos')).toEqual(['old', 'old', 'taken'])
    })

    it('rejects an empty or unusable slug before writing', async () => {
        for (const value of ['', '  ', '!!!', 42])
            await expect(updatePost('old', edit(value))).rejects.toThrow(
                ContentValidationError
            )
        expect(slugs('dirpost')).toEqual(['old', 'taken'])
    })

    it('keeps the current slug when it is sent back unchanged', async () => {
        store.collections.dirpost.push(post('Legacy_Slug'))
        await updatePost('Legacy_Slug', edit('Legacy_Slug'))
        await updatePost('Legacy_Slug', edit(undefined))
        expect(slugs('dirpost')).toContain('Legacy_Slug')
        // Normalizing to the same slug is not a move either.
        await updatePost('old', edit(' OLD '))
        expect(slugs('post_kudos')).toEqual(['old', 'old', 'taken'])
    })

    it('answers null for a missing Post without touching kudos records', async () => {
        expect(await updatePost('missing', edit('fresh'))).toBeNull()
        expect(slugs('post_kudos')).toEqual(['old', 'old', 'taken'])
    })

    it('moves kudos records and drops ones a deleted Post left under the new slug', async () => {
        store.collections.post_kudos.push({
            _id: new ObjectId(),
            slug: 'fresh',
            clientId: 'orphan',
        })
        await updatePost('old', edit('fresh'))
        expect(
            store.collections.post_kudos.map((d) => [d.slug, d.clientId])
        ).toEqual([
            ['fresh', 'a'],
            ['fresh', 'b'],
            ['taken', 'a'],
        ])
    })

    it('relinks Posts and projects that link to the old address', async () => {
        store.collections.dirpost.push(
            post('linker', {
                content: 'See [it](/w/old#a) and /w/older.',
                summary: 'Was https://dir.thisnot.my.id/w/old',
            })
        )
        store.collections.dirart.push({
            _id: new ObjectId(),
            slug: 'project',
            content: '<a href="/w/old">post</a>',
        })
        await updatePost('old', edit('fresh'))
        const linker = store.collections.dirpost.find(
            (d) => d.slug === 'linker'
        )
        expect(linker).toMatchObject({
            content: 'See [it](/w/fresh#a) and /w/older.',
            summary: 'Was https://dir.thisnot.my.id/w/fresh',
        })
        expect(store.collections.dirart[0].content).toBe(
            '<a href="/w/fresh">post</a>'
        )
    })

    it('purges the old and the new address after a move', () => {
        expect(
            postKind.detailPaths?.({ key: 'old', item: post('fresh') as never })
        ).toEqual(['/w/old', '/w/fresh'])
        expect(
            postKind.detailPaths?.({ key: 'same', item: post('same') as never })
        ).toEqual(['/w/same'])
        expect(postKind.detailPaths?.({ key: 'gone' })).toEqual(['/w/gone'])
    })
})

describe('creating a Post', () => {
    it('rejects an address another Post already uses', async () => {
        await expect(
            createPost({ title: 'Taken', content: 'Text' })
        ).rejects.toThrow(ContentConflictError)
        await expect(
            createPost({ title: 'Other', slug: 'TAKEN', content: 'Text' })
        ).rejects.toThrow(ContentConflictError)
        expect(slugs('dirpost')).toEqual(['old', 'taken'])
    })
})
