import { describe, expect, it } from 'vitest'

import type { PostCitation } from '@/lib/shared/citations'
import {
    citationSummary,
    citeSnippet,
    fromCitationList,
    toCitationList,
} from './citationList'

const jane: PostCitation = {
    author: 'Jane Doe',
    title: 'The Nature of Things',
    year: '2024',
}
const odell: PostCitation = {
    author: 'Jenny Odell',
    title: 'How to Do Nothing',
}
const blank: PostCitation = {
    author: '',
    title: '',
    url: '',
    publisher: '',
    year: '',
    note: '',
}

describe('toCitationList', () => {
    it('turns no value into an empty list', () => {
        expect(toCitationList(undefined)).toEqual([])
        expect(toCitationList(null)).toEqual([])
        expect(toCitationList([])).toEqual([])
    })

    it('wraps one source and keeps an array as is', () => {
        expect(toCitationList(jane)).toEqual([jane])
        expect(toCitationList([jane, odell])).toEqual([jane, odell])
    })
})

describe('fromCitationList', () => {
    it('stores nothing when no entry has data', () => {
        expect(fromCitationList([])).toBeUndefined()
        expect(fromCitationList([blank])).toBeUndefined()
        expect(
            fromCitationList([blank, { author: '  ', note: '\n' }])
        ).toBeUndefined()
    })

    it('stores one source as an object', () => {
        expect(fromCitationList([jane])).toBe(jane)
    })

    it('stores several sources as an array', () => {
        expect(fromCitationList([jane, odell])).toEqual([jane, odell])
    })

    it('keeps a blank entry while another has data, so numbering holds', () => {
        expect(fromCitationList([jane, blank])).toEqual([jane, blank])
        expect(fromCitationList([blank, jane])).toEqual([blank, jane])
    })

    it('stores a lone remaining source as an object', () => {
        expect(fromCitationList([odell])).toEqual(odell)
    })
})

describe('round trip', () => {
    it('keeps an object', () => {
        expect(fromCitationList(toCitationList(jane))).toEqual(jane)
    })

    it('keeps an array of several sources', () => {
        expect(fromCitationList(toCitationList([jane, odell]))).toEqual([
            jane,
            odell,
        ])
    })

    it('keeps an array with a blank entry', () => {
        expect(fromCitationList(toCitationList([jane, blank]))).toEqual([
            jane,
            blank,
        ])
    })

    it('keeps no value as no value', () => {
        expect(fromCitationList(toCitationList(undefined))).toBeUndefined()
        expect(fromCitationList(toCitationList(null))).toBeUndefined()
    })
})

describe('citeSnippet', () => {
    it('uses the bare marker for a single source', () => {
        expect(citeSnippet(0, 1)).toBe('<Cite />')
    })

    it('numbers the marker from 1 when there are several', () => {
        expect(citeSnippet(0, 3)).toBe('<Cite n={1} />')
        expect(citeSnippet(2, 3)).toBe('<Cite n={3} />')
    })
})

describe('citationSummary', () => {
    it('joins author and title and adds the year', () => {
        expect(citationSummary(jane)).toBe(
            'Jane Doe — The Nature of Things (2024)'
        )
    })

    it('works with only an author or only a title', () => {
        expect(citationSummary({ author: 'Jane Doe', year: '2024' })).toBe(
            'Jane Doe (2024)'
        )
        expect(citationSummary({ title: 'The Nature of Things' })).toBe(
            'The Nature of Things'
        )
    })

    it('trims the parts', () => {
        expect(
            citationSummary({ author: ' Jane ', title: ' T ', year: ' 1 ' })
        ).toBe('Jane — T (1)')
    })

    it('falls back to the URL host', () => {
        expect(
            citationSummary({
                url: 'https://example.com/a/b?c=1',
                year: '2024',
            })
        ).toBe('example.com')
        expect(citationSummary({ url: 'example.org/page' })).toBe('example.org')
    })

    it('falls back to a placeholder when nothing usable is there', () => {
        expect(citationSummary(blank)).toBe('Untitled source')
        expect(citationSummary({ url: 'not a url' })).toBe('Untitled source')
        expect(citationSummary({ publisher: 'MIT Press' })).toBe(
            'Untitled source'
        )
    })
})
