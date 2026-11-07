import { describe, expect, it } from 'vitest'
import {
    createDraftStore,
    draftAge,
    draftToOffer,
    type DraftStorage,
} from './draftStore'

function memoryStorage(): DraftStorage & { items: Map<string, string> } {
    const items = new Map<string, string>()
    return {
        items,
        getItem: (k) => items.get(k) ?? null,
        setItem: (k, v) => void items.set(k, v),
        removeItem: (k) => void items.delete(k),
    }
}

describe('draft store', () => {
    it('keeps one draft per editor key', () => {
        const storage = memoryStorage()
        const drafts = createDraftStore(() => storage)
        drafts.write('posts:new', 'Hello', 1000)
        expect(drafts.read('posts:new')).toEqual({
            text: 'Hello',
            savedAt: 1000,
        })
        expect(drafts.read('posts:other')).toBeNull()
    })

    it('ignores stored values that are not drafts', () => {
        const storage = memoryStorage()
        storage.items.set('md-draft:posts:new', '{not json')
        storage.items.set('md-draft:posts:a', JSON.stringify({ text: 1 }))
        const drafts = createDraftStore(() => storage)
        expect(drafts.read('posts:new')).toBeNull()
        expect(drafts.read('posts:a')).toBeNull()
    })

    it('does not revive text that was just saved for real', () => {
        const storage = memoryStorage()
        const drafts = createDraftStore(() => storage)
        drafts.write('posts:new', 'Saved text', 1)
        drafts.clear('posts:new', 'Saved text')
        drafts.write('posts:new', 'Saved text', 2)
        expect(drafts.read('posts:new')).toBeNull()
        drafts.write('posts:new', 'Saved text, then more', 3)
        expect(drafts.read('posts:new')?.text).toBe('Saved text, then more')
    })

    it('turns drafts off when storage is missing or throws', () => {
        const none = createDraftStore(() => null)
        none.write('posts:new', 'x', 1)
        expect(none.read('posts:new')).toBeNull()
        const broken = createDraftStore(() => {
            throw new Error('denied')
        })
        expect(() => broken.write('posts:new', 'x', 1)).not.toThrow()
        expect(broken.read('posts:new')).toBeNull()
    })
})

describe('offering a draft', () => {
    it('offers only text the editor did not load', () => {
        const draft = { text: 'typed', savedAt: 0 }
        expect(draftToOffer(draft, 'loaded')).toBe(draft)
        expect(draftToOffer(draft, 'typed')).toBeNull()
        expect(draftToOffer({ text: '  ', savedAt: 0 }, '')).toBeNull()
        expect(draftToOffer(null, '')).toBeNull()
    })

    it('says how old a draft is', () => {
        const min = 60_000
        expect(draftAge(0, 30_000)).toBe('just now')
        expect(draftAge(0, 5 * min)).toBe('5 min ago')
        expect(draftAge(0, 3 * 60 * min)).toBe('3 h ago')
        expect(draftAge(0, 24 * 60 * min)).toBe('1 day ago')
        expect(draftAge(0, 72 * 60 * min)).toBe('3 days ago')
    })
})
