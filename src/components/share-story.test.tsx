import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ShareStoryButton from './share-story'

describe('ShareStoryButton', () => {
    it('renders the trigger on the server without a portal', () => {
        const html = renderToStaticMarkup(
            <ShareStoryButton
                kind="quote"
                id="abc123"
                note="A short quote"
                author="Someone"
            />
        )
        expect(html).toContain('aria-label="Share quote"')
        expect(html).toContain('aria-haspopup="menu"')
        expect(html).toContain('Share')
    })

    it('does not render the closed menu', () => {
        const html = renderToStaticMarkup(
            <ShareStoryButton
                kind="song"
                id="song1"
                title="A Title"
                singer="A Singer"
            />
        )
        expect(html).not.toContain('role="menu"')
        expect(html).not.toContain('Copy link')
    })

    it('keeps the dashed box by default and drops it when quiet', () => {
        const source = {
            kind: 'quote',
            id: 'abc123',
            note: 'A short quote',
            author: 'Someone',
        } as const
        const boxed = renderToStaticMarkup(<ShareStoryButton {...source} />)
        const quiet = renderToStaticMarkup(
            <ShareStoryButton quiet {...source} />
        )
        expect(boxed).toContain('border-dashed')
        expect(quiet).not.toContain('border-dashed')
        expect(quiet).toContain('h-11')
        expect(quiet).toContain('aria-label="Share quote"')
    })
})
