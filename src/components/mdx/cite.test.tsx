import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Cite from './cite'

describe('Cite component', () => {
    it('renders default citation pointer with #citation target and 1 label', () => {
        const html = renderToStaticMarkup(<Cite />)
        expect(html).toContain('href="#citation"')
        // A bare cite is source 1, so a single source's back-link (#cite-ref-1) finds it.
        expect(html).toContain('id="cite-ref-1"')
        expect(html).toContain('>1</a>')
        expect(html).toContain('aria-label="Citation reference: 1"')
    })

    it('renders custom label and targetId', () => {
        const html = renderToStaticMarkup(
            <Cite label="2" targetId="source-alpha" />
        )
        expect(html).toContain('href="#source-alpha"')
        expect(html).toContain('id="cite-ref-source-alpha"')
        expect(html).toContain('>2</a>')
        expect(html).toContain('aria-label="Citation reference: 2"')
    })

    it('renders pinpoint page reference when p or page is provided', () => {
        const html = renderToStaticMarkup(<Cite p="p. 42" />)
        expect(html).toContain('>1</a>')
        expect(html).toContain('title="Citation 1, p. 42. Jump to source"')
        expect(html).toContain('aria-label="Citation reference: 1: p. 42"')
    })

    it('renders custom children as display text', () => {
        const html = renderToStaticMarkup(
            <Cite targetId="citation">Source</Cite>
        )
        expect(html).toContain('href="#citation"')
        expect(html).toContain('>Source</a>')
    })

    it('strips leading hash from targetId when constructing refId', () => {
        const html = renderToStaticMarkup(<Cite targetId="#my-ref" />)
        expect(html).toContain('href="#my-ref"')
        expect(html).toContain('id="cite-ref-my-ref"')
    })

    it('renders numbered citation with n prop and target #citation-N', () => {
        const html = renderToStaticMarkup(<Cite n={2} />)
        expect(html).toContain('href="#citation-2"')
        expect(html).toContain('id="cite-ref-2"')
        expect(html).toContain('>2</a>')
        expect(html).toContain('aria-label="Citation reference: 2"')
    })

    it('suffixes the id of repeat cites to one source', () => {
        const html = renderToStaticMarkup(<Cite n="2" occurrence="3" />)
        expect(html).toContain('href="#citation-2"')
        expect(html).toContain('id="cite-ref-2-3"')
    })

    it('shows the listed number while linking to the editor number', () => {
        const html = renderToStaticMarkup(<Cite n={2} shownAs="4" />)
        expect(html).toContain('href="#citation-2"')
        expect(html).toContain('id="cite-ref-2"')
        expect(html).toContain('>4</a>')
    })

    it('combines n prop with page reference', () => {
        const html = renderToStaticMarkup(<Cite n={3} p="p. 88" />)
        expect(html).toContain('href="#citation-3"')
        expect(html).toContain('id="cite-ref-3"')
        expect(html).toContain('>3</a>')
        expect(html).toContain('aria-label="Citation reference: 3: p. 88"')
    })
})

describe('normalizeCitations helper', () => {
    it('handles undefined, null, and empty objects', async () => {
        const { normalizeCitations } = await import('@/lib/shared/citations')
        expect(normalizeCitations(undefined)).toEqual([])
        expect(normalizeCitations(null)).toEqual([])
        expect(normalizeCitations({ author: '', title: '   ' })).toEqual([])
    })

    it('wraps a single citation in an array', async () => {
        const { normalizeCitations } = await import('@/lib/shared/citations')
        const single = { author: 'Alice', title: 'Adventures' }
        expect(normalizeCitations(single)).toEqual([single])
    })

    it('filters out blank entries from a citation array', async () => {
        const { normalizeCitations } = await import('@/lib/shared/citations')
        const arr = [
            { author: 'Alice', title: 'Book 1' },
            { author: '', title: '' },
            { author: 'Bob', title: 'Book 2' },
        ]
        expect(normalizeCitations(arr)).toEqual([
            { author: 'Alice', title: 'Book 1' },
            { author: 'Bob', title: 'Book 2' },
        ])
    })
})

describe('PostCitation component', () => {
    it('renders APA-formatted bibliography with inverted authors and italic titles', async () => {
        const PostCitation = (
            await import('@/components/article/post-citation')
        ).default
        const html = renderToStaticMarkup(
            <PostCitation
                citation={[
                    { author: 'Jane Doe', title: 'First Source', year: '2023' },
                    {
                        author: 'John Smith',
                        title: 'Second Source',
                        year: '2024',
                    },
                ]}
            />
        )
        expect(html).toContain('id="citation"')
        expect(html).toContain('id="citation-1"')
        expect(html).toContain('id="citation-2"')
        // Authors inverted Last, Initial.
        expect(html).toContain('Doe, J.')
        expect(html).toContain('Smith, J.')
        // Titles italic without quotes, year in parentheses
        expect(html).toContain('<em')
        expect(html).toContain('First Source')
        expect(html).toContain('Second Source')
        expect(html).not.toContain('&quot;First Source&quot;')
        expect(html).toContain('(2023)')
        expect(html).toContain('(2024)')
        // Backrefs still present (Cite anchors)
        expect(html).toContain('href="#cite-ref-1"')
        expect(html).toContain('href="#cite-ref-2"')
        // References heading for multiple entries
        expect(html).toContain('References')
    })

    it('keeps editor numbers on anchors after the A-Z sort', async () => {
        const PostCitation = (
            await import('@/components/article/post-citation')
        ).default
        const html = renderToStaticMarkup(
            <PostCitation
                citation={[
                    { author: 'John Smith', title: 'Zebra Book', year: '2024' },
                    { author: 'Jane Doe', title: 'Alpha Book', year: '2023' },
                ]}
            />
        )
        // Doe is listed first as [1] but stays source 2, the target of <Cite n={2} />.
        const doe = html.slice(html.indexOf('id="citation-2"'))
        expect(html.indexOf('id="citation-2"')).toBeLessThan(
            html.indexOf('id="citation-1"')
        )
        expect(doe.slice(0, doe.indexOf('</li>'))).toContain('Doe, J.')
        expect(doe.slice(0, doe.indexOf('</li>'))).toContain(
            'href="#cite-ref-2"'
        )
    })

    it('maps editor numbers to listed numbers, skipping blank sources', async () => {
        const { citationLabels } = await import('@/lib/shared/citations')
        const labels = citationLabels([
            { author: 'John Smith', title: 'Zebra Book' },
            { author: '', title: ' ' },
            { author: 'Jane Doe', title: 'Alpha Book' },
        ])
        expect([...labels]).toEqual([
            ['3', '1'],
            ['1', '2'],
        ])
    })

    it('sorts entries alphabetically by last name (APA A-Z)', async () => {
        const PostCitation = (
            await import('@/components/article/post-citation')
        ).default
        const html = renderToStaticMarkup(
            <PostCitation
                citation={[
                    { author: 'John Smith', title: 'Zebra Book', year: '2024' },
                    { author: 'Jane Doe', title: 'Alpha Book', year: '2023' },
                ]}
            />
        )
        const doeIdx = html.indexOf('Doe, J.')
        const smithIdx = html.indexOf('Smith, J.')
        expect(doeIdx).toBeGreaterThan(-1)
        expect(smithIdx).toBeGreaterThan(-1)
        expect(doeIdx).toBeLessThan(smithIdx)
    })

    it('renders single citation without visible enumeration but with back-link', async () => {
        const PostCitation = (
            await import('@/components/article/post-citation')
        ).default
        const html = renderToStaticMarkup(
            <PostCitation
                citation={{
                    author: 'Jane Doe',
                    title: 'Solo Work',
                    year: '2023',
                }}
            />
        )
        expect(html).toContain('Doe, J.')
        expect(html).toContain('<em')
        expect(html).toContain('Solo Work')
        expect(html).toContain('href="#cite-ref-1"')
        expect(html).toContain('Back to text')
    })
})

describe('formatAuthorsAPA helper', () => {
    it('inverts single author to Last, Initial.', async () => {
        const { formatAuthorsAPA } = await import('@/lib/shared/citations')
        expect(formatAuthorsAPA('Jane Doe')).toBe('Doe, J.')
        expect(formatAuthorsAPA('John Michael Smith')).toBe('Smith, J. M.')
        expect(formatAuthorsAPA('Doe, Jane')).toBe('Doe, J.')
    })

    it('formats two authors with APA ampersand', async () => {
        const { formatAuthorsAPA } = await import('@/lib/shared/citations')
        expect(formatAuthorsAPA('Jane Doe and John Smith')).toBe(
            'Doe, J., & Smith, J.'
        )
    })

    it('uses et al. when more than 6 authors', async () => {
        const { formatAuthorsAPA } = await import('@/lib/shared/citations')
        const many = 'A One, B Two, C Three, D Four, E Five, F Six, G Seven'
        expect(formatAuthorsAPA(many)).toContain('et al.')
    })
})
