import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ContentApi } from '@/lib/client/admin-api'
import type { ArtPost } from '@/lib/server/content/art-posts'
import type { Song } from '@/lib/server/content/songs'
import type { Tag } from '@/lib/server/content/tags'
import { toDateTimeLocal } from '../editor/dateTimeLocal'
import {
    createItem,
    editHref,
    openEdit,
    saveEdit,
    type AdminKind,
} from './contentEditor'
import { artPostAdmin } from './kinds/artPosts'
import { songAdmin } from './kinds/songs'
import { tagAdmin } from './kinds/tags'

/** An in-memory stand-in for the admin HTTP calls of one kind. */
function fakeApi<Doc>(doc: Doc) {
    return {
        list: vi.fn(async () => [doc]),
        get: vi.fn(async () => doc),
        create: vi.fn(async () => {}),
        update: vi.fn(async () => {}),
        remove: vi.fn(async () => {}),
    } satisfies ContentApi<Doc>
}

function withApi<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>,
    doc: Doc
) {
    const api = fakeApi(doc)
    return { kind: { ...kind, api }, api }
}

const song: Song = {
    _id: 'song-1',
    title: 'Blue',
    singer: 'Someone',
    date: '2026-03-04T05:06:07.890Z',
}

const artPost: ArtPost = {
    _id: 'art-1',
    slug: 'old-name',
    title: 'Loom',
    content: 'Text',
    author: 'me',
    publishedAt: '2026-01-02T03:04:05.000Z',
}

const tag: Tag = {
    _id: 'tag-1',
    name: 'Reading',
    slug: 'reading',
    createdAt: '2026-01-01T00:00:00.000Z',
}

afterEach(() => {
    vi.useRealTimers()
})

describe('opening an editor', () => {
    it('loads the item, converts it to form values and keys it', async () => {
        const { kind, api } = withApi(songAdmin, song)
        const { doc, session } = await openEdit(kind, 'song-1')
        expect(api.get).toHaveBeenCalledWith('song-1')
        expect(doc).toBe(song)
        expect(session).toEqual({
            key: 'song-1',
            baseline: {
                title: 'Blue',
                singer: 'Someone',
                lyric: '',
                cover: '',
                date: toDateTimeLocal(song.date),
            },
        })
    })
})

describe('saving an edit', () => {
    it('leaves an unchanged date out so the stored timestamp is kept', async () => {
        const { kind, api } = withApi(songAdmin, song)
        const { session } = await openEdit(kind, 'song-1')
        await saveEdit(kind, session, { ...session.baseline, title: 'Red' })
        expect(api.update).toHaveBeenCalledWith('song-1', {
            title: 'Red',
            singer: 'Someone',
            lyric: '',
            cover: '',
            date: undefined,
        })
    })

    it('sends a changed date, then treats the saved values as the new baseline', async () => {
        const { kind, api } = withApi(songAdmin, song)
        const { session } = await openEdit(kind, 'song-1')
        const moved = { ...session.baseline, date: '2026-05-06T07:08' }
        const next = await saveEdit(kind, session, moved)
        expect(api.update).toHaveBeenLastCalledWith(
            'song-1',
            expect.objectContaining({
                date: new Date('2026-05-06T07:08').toISOString(),
            })
        )
        expect(next.baseline).toBe(moved)

        await saveEdit(kind, next, moved)
        expect(api.update).toHaveBeenLastCalledWith(
            'song-1',
            expect.objectContaining({ date: undefined })
        )
    })

    it('follows a renamed project slug for the next save', async () => {
        const { kind, api } = withApi(artPostAdmin, artPost)
        const { session } = await openEdit(kind, 'old-name')
        const renamed = { ...session.baseline, slug: 'new-name' }
        const next = await saveEdit(kind, session, renamed)
        expect(api.update).toHaveBeenLastCalledWith(
            'old-name',
            expect.objectContaining({ slug: 'new-name' })
        )
        expect(next.key).toBe('new-name')

        await saveEdit(kind, next, renamed)
        expect(api.update).toHaveBeenLastCalledWith(
            'new-name',
            expect.anything()
        )
    })

    it('keeps the key for kinds addressed by id', async () => {
        const { kind } = withApi(songAdmin, song)
        const { session } = await openEdit(kind, 'song-1')
        const next = await saveEdit(kind, session, session.baseline)
        expect(next.key).toBe('song-1')
    })

    it('surfaces the request failure to the form', async () => {
        const { kind, api } = withApi(songAdmin, song)
        api.update.mockRejectedValueOnce(new Error('Title is required'))
        const { session } = await openEdit(kind, 'song-1')
        await expect(saveEdit(kind, session, session.baseline)).rejects.toThrow(
            'Title is required'
        )
    })
})

describe('validation before any request', () => {
    it('refuses a blank Tag name on create and on save', async () => {
        const { kind, api } = withApi(tagAdmin, tag)
        const blank = { name: '  ', description: '', icon: '' }
        await expect(createItem(kind, blank)).rejects.toThrow(
            'Give the tag a name.'
        )
        const { session } = await openEdit(kind, 'tag-1')
        await expect(saveEdit(kind, session, blank)).rejects.toThrow(
            'Give the tag a name.'
        )
        expect(api.create).not.toHaveBeenCalled()
        expect(api.update).not.toHaveBeenCalled()
    })
})

describe('creating', () => {
    it('stamps a blank date with the current time', async () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-11-07T10:00:00.000Z'))
        const { kind, api } = withApi(songAdmin, song)
        await createItem(kind, { ...songAdmin.empty, title: 'New' })
        expect(api.create).toHaveBeenCalledWith(
            expect.objectContaining({
                title: 'New',
                date: '2026-11-07T10:00:00.000Z',
            })
        )
    })
})

describe('edit links', () => {
    it('address each item by its key, encoded', () => {
        expect(editHref(songAdmin, song)).toBe('/x/songs/edit/song-1')
        expect(editHref(artPostAdmin, { ...artPost, slug: 'a b' })).toBe(
            '/x/artposts/edit/a%20b'
        )
    })
})
