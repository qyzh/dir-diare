import { describe, expect, it } from 'vitest'
import type { Note } from '@/lib/server/content/notes'
import type { Post } from '@/lib/server/content/posts'
import { noteAdmin } from './notes'
import { postAdmin, postStatusChange } from './posts'
import { tagAdmin } from './tags'

const post: Post = {
    _id: 'post-1',
    slug: 'hello',
    title: 'Hello',
    content: 'Text',
    author: 'me',
    status: 'published',
    publishedAt: '2026-01-02T03:04:05.000Z',
    citation: { title: 'Book', author: 'A' } as Post['citation'],
}

describe('Post', () => {
    it('fills missing optional fields with form defaults', () => {
        const values = postAdmin.toValues({
            ...post,
            tags: undefined,
            summary: undefined,
            citation: null,
        })
        expect(values).toMatchObject({
            tags: [],
            summary: '',
            citation: undefined,
            updatedAt: '',
        })
    })

    it('sends null to clear a removed reference, and omits it on create', () => {
        const values = postAdmin.toValues(post)
        const cleared = { ...values, citation: undefined }
        expect(postAdmin.toUpdateBody(cleared, values)).toHaveProperty(
            'citation',
            null
        )
        expect(postAdmin.toCreateBody(cleared)).not.toHaveProperty('citation')
    })

    it('sends the slug only when edited and follows it after a save', () => {
        const values = postAdmin.toValues(post)
        expect(values.slug).toBe('hello')
        expect(postAdmin.toUpdateBody(values, values)).toHaveProperty(
            'slug',
            undefined
        )
        const moved = { ...values, slug: 'Hello Again' }
        expect(postAdmin.toUpdateBody(moved, values)).toHaveProperty(
            'slug',
            'Hello Again'
        )
        expect(postAdmin.keyAfterSave?.(moved, 'hello')).toBe('hello-again')
        expect(postAdmin.keyAfterSave?.(values, 'hello')).toBe('hello')
    })

    it('lets a new post make its slug from the title, and refuses an unusable one', () => {
        const blank = { ...postAdmin.empty, title: 'T', content: 'x' }
        expect(postAdmin.toCreateBody(blank)).not.toHaveProperty('slug')
        expect(
            postAdmin.toCreateBody({ ...blank, slug: 'mine' })
        ).toHaveProperty('slug', 'mine')
        expect(postAdmin.validate?.(blank)).toBeUndefined()
        expect(postAdmin.validate?.({ ...blank, slug: '!!!' })).toBe(
            'The slug needs at least one letter or digit'
        )
    })

    it('says whether a saved post is live or a draft', () => {
        const values = postAdmin.toValues(post)
        expect(postAdmin.savedMessage(values)).toBe('“Hello” saved and live')
        expect(postAdmin.savedMessage({ ...values, status: 'draft' })).toBe(
            '“Hello” saved as draft'
        )
    })

    it('sends the whole post when publishing from the list', () => {
        const change = postStatusChange(
            { ...post, status: 'draft', tags: undefined },
            'published'
        )
        expect(change.body).toEqual({
            title: 'Hello',
            content: 'Text',
            tags: [],
            summary: '',
            author: 'me',
            status: 'published',
        })
        expect(change.failure).toBe('Failed to publish post')
        expect(change.success).toBe('“Hello” published')
        expect(postStatusChange(post, 'draft').success).toBe(
            '“Hello” moved to draft'
        )
    })
})

describe('Note', () => {
    it('keeps blank attribution editable', () => {
        const note: Note = {
            _id: 'note-1',
            note: 'Line',
            date: '2026-01-02T03:04:05.000Z',
        }
        expect(noteAdmin.toValues(note)).toMatchObject({
            author: '',
            source: '',
        })
    })
})

describe('Tag', () => {
    it('trims what it sends', () => {
        expect(
            tagAdmin.toCreateBody({
                name: ' Reading ',
                description: ' Books ',
                icon: 'book',
            })
        ).toEqual({ name: 'Reading', description: 'Books', icon: 'book' })
    })
})
