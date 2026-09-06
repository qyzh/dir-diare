import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import UKCite from './ukcite'

describe('UKCite component', () => {
    it('renders default citation pointer with #citation target and [1] label', () => {
        const html = renderToStaticMarkup(<UKCite />)
        expect(html).toContain('href="#citation"')
        expect(html).toContain('id="cite-ref-citation"')
        expect(html).toContain('[1]')
        expect(html).toContain('aria-label="Citation reference: 1"')
    })

    it('renders custom label and targetId', () => {
        const html = renderToStaticMarkup(
            <UKCite label="2" targetId="source-alpha" />
        )
        expect(html).toContain('href="#source-alpha"')
        expect(html).toContain('id="cite-ref-source-alpha"')
        expect(html).toContain('[2]')
        expect(html).toContain('aria-label="Citation reference: 2"')
    })

    it('renders pinpoint page reference when p or page is provided', () => {
        const html = renderToStaticMarkup(<UKCite p="p. 42" />)
        expect(html).toContain('[1: p. 42]')
        expect(html).toContain('aria-label="Citation reference: 1: p. 42"')
    })

    it('renders custom children as display text', () => {
        const html = renderToStaticMarkup(
            <UKCite targetId="citation">Source</UKCite>
        )
        expect(html).toContain('href="#citation"')
        expect(html).toContain('[Source]')
    })

    it('strips leading hash from targetId when constructing refId', () => {
        const html = renderToStaticMarkup(<UKCite targetId="#my-ref" />)
        expect(html).toContain('href="#my-ref"')
        expect(html).toContain('id="cite-ref-my-ref"')
    })
})
