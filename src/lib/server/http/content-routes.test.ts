import { beforeEach, expect, it, vi } from 'vitest'
import { ObjectId } from 'mongodb'
import { NextRequest } from 'next/server'
import { POST as post } from '@/app/api/posts/route'
import { PUT as editPost } from '@/app/api/posts/[slug]/route'
import { POST as art } from '@/app/api/artposts/route'
import { PUT as editArt } from '@/app/api/artposts/[slug]/route'
import { POST as song } from '@/app/api/songs/route'
import { PUT as editSong } from '@/app/api/songs/[id]/route'
import { POST as note } from '@/app/api/noteqs/route'
import { PUT as editNote } from '@/app/api/noteqs/[id]/route'
import { POST as tag } from '@/app/api/tags/route'
import { GET as getTag, PUT as editTag } from '@/app/api/tags/[id]/route'

const adapter = vi.hoisted(() => ({
    auth: vi.fn(),
    findOne: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    collection: vi.fn(),
    invalidate: vi.fn(),
}))
vi.mock('../storage/mongodb', () => ({
    default: Promise.resolve({
        db: () => ({ collection: adapter.collection }),
    }),
}))
vi.mock('next/cache', () => ({
    unstable_cache: (fn: unknown) => fn,
    revalidateTag: adapter.invalidate,
    revalidatePath: adapter.invalidate,
}))
vi.mock('./api-helpers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./api-helpers')>()),
    checkAuth: adapter.auth,
}))

const id = String(new ObjectId())
const edits = { params: Promise.resolve({ id, slug: 'hello' }) }
const routes = [
    post,
    art,
    song,
    note,
    tag,
    (r: NextRequest) => editPost(r, edits),
    (r: NextRequest) => editArt(r, edits),
    (r: NextRequest) => editSong(r, edits),
    (r: NextRequest) => editNote(r, edits),
    (r: NextRequest) => editTag(r, edits),
]
const createCases = [
    {
        name: 'Post',
        run: post,
        valid: { title: 'Hello', content: 'Text', status: 'published' },
        invalid: { title: 'Hello', content: 'Text', status: 'invalid' },
    },
    {
        name: 'ArtPost',
        run: art,
        valid: { title: 'Work', content: 'Text', slug: 'work' },
        invalid: { title: 'Work', content: 123, slug: 'work' },
    },
    {
        name: 'Song',
        run: song,
        valid: { title: 'Title', singer: 'Singer', lyric: '', cover: '' },
        invalid: { title: 'Title', singer: 123 },
    },
    {
        name: 'Note',
        run: note,
        valid: { note: 'Note', author: 'Writer', source: '' },
        invalid: { note: 'Note', date: 'not-a-date' },
    },
    {
        name: 'Tag',
        run: tag,
        valid: { name: 'Reading', description: '', icon: '' },
        invalid: { name: 123 },
    },
]

function request(body: unknown) {
    return new NextRequest('https://example.test/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })
}

beforeEach(() => {
    vi.clearAllMocks()
    adapter.auth.mockResolvedValue({ authorized: true })
    adapter.findOne.mockResolvedValue(null)
    adapter.collection.mockReturnValue({
        findOne: adapter.findOne,
        insertOne: adapter.insert,
        findOneAndUpdate: adapter.update,
    })
    adapter.insert.mockResolvedValue({ insertedId: new ObjectId() })
    adapter.update.mockResolvedValue({ _id: new ObjectId() })
})

it.each(createCases)(
    'accepts the existing $name form fields and invalidates after success',
    async ({ run, valid }) => {
        expect((await run(request(valid)))?.status).toBe(201)
        expect(adapter.insert).toHaveBeenCalledOnce()
        expect(adapter.invalidate).toHaveBeenCalled()
    }
)

it.each(createCases)(
    'returns 400 for invalid $name input before persisting or invalidating',
    async ({ run, invalid }) => {
        const response = await run(request(invalid))
        expect(response?.status).toBe(400)
        expect(await response?.json()).toHaveProperty(
            'error',
            expect.any(String)
        )
        expect(adapter.collection).not.toHaveBeenCalled()
        expect(adapter.invalidate).not.toHaveBeenCalled()
    }
)

it('rejects malformed JSON and non-object bodies consistently across create and edit routes', async () => {
    for (const run of routes) {
        const invalidJson = new NextRequest(
            'https://example.test/api/content',
            { method: 'POST', body: '{' }
        )
        expect((await run(invalidJson))?.status).toBe(400)
        expect((await run(request(null)))?.status).toBe(400)
    }
    expect(adapter.collection).not.toHaveBeenCalled()
    expect(adapter.invalidate).not.toHaveBeenCalled()
})

it('retains authorization checks before reading any write body', async () => {
    adapter.auth.mockResolvedValue({
        authorized: false,
        response: new Response('Unauthorized', { status: 401 }),
    })
    for (const run of routes)
        expect((await run(request(null)))?.status).toBe(401)
    expect(adapter.collection).not.toHaveBeenCalled()
})

it('returns a generic 500 for storage failure without leaking internal details', async () => {
    adapter.insert.mockRejectedValueOnce(new Error('private database host'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        const response = await post(
            request({ title: 'Title', content: 'Text' })
        )
        expect(response?.status).toBe(500)
        expect(await response?.text()).not.toContain('private database host')
        expect(adapter.invalidate).not.toHaveBeenCalled()
    } finally {
        log.mockRestore()
    }
})

it('reads one Tag by id so the editor can load it on its own', async () => {
    adapter.findOne.mockResolvedValueOnce({
        _id: new ObjectId(id),
        name: 'Reading',
        slug: 'reading',
    })
    const found = await getTag(request(null), edits)
    expect(found.status).toBe(200)
    expect(await found.json()).toMatchObject({ _id: id, name: 'Reading' })

    const missing = await getTag(request(null), edits)
    expect(missing.status).toBe(404)
})
