import { describe, expect, it } from 'vitest'
import {
    buildImageMarkdown,
    imageJsxSnippet,
    imageSizesFor,
    normalizeImageSpan,
    parseImageTitle,
    resolveImageOptions,
    type ImageSpan,
} from './mdx-image'

describe('normalizeImageSpan', () => {
    it('accepts each keyword', () => {
        expect(normalizeImageSpan('normal')).toBe('normal')
        expect(normalizeImageSpan('wide')).toBe('wide')
        expect(normalizeImageSpan('full')).toBe('full')
    })

    it('treats outflow as wide, ignoring case and spaces', () => {
        expect(normalizeImageSpan('OUTFLOW')).toBe('wide')
        expect(normalizeImageSpan(' Full ')).toBe('full')
    })

    it('falls back to normal', () => {
        expect(normalizeImageSpan('huge')).toBe('normal')
        expect(normalizeImageSpan(undefined)).toBe('normal')
        expect(normalizeImageSpan(3)).toBe('normal')
    })
})

describe('parseImageTitle', () => {
    it('reads a keyword alone', () => {
        expect(parseImageTitle('wide')).toEqual({ span: 'wide' })
        expect(parseImageTitle('WIDE')).toEqual({ span: 'wide' })
        expect(parseImageTitle('outflow')).toEqual({ span: 'wide' })
    })

    it('reads keyword and caption', () => {
        expect(parseImageTitle('wide | cap')).toEqual({
            span: 'wide',
            caption: 'cap',
        })
        expect(parseImageTitle('full|cap')).toEqual({
            span: 'full',
            caption: 'cap',
        })
    })

    it('reads a caption without a keyword', () => {
        expect(parseImageTitle('| cap')).toEqual({ caption: 'cap' })
    })

    it('reads an empty caption', () => {
        expect(parseImageTitle('wide |')).toEqual({
            span: 'wide',
            caption: '',
        })
    })

    it('splits only on the first pipe', () => {
        expect(parseImageTitle('full | a | b')).toEqual({
            span: 'full',
            caption: 'a | b',
        })
    })

    it('ignores titles that are not shortcuts', () => {
        expect(parseImageTitle('a sunset')).toBeNull()
        expect(parseImageTitle('wide open fields')).toBeNull()
        expect(parseImageTitle('wide open | x')).toBeNull()
        expect(parseImageTitle('')).toBeNull()
        expect(parseImageTitle(undefined)).toBeNull()
    })
})

describe('resolveImageOptions', () => {
    it('keeps alt as the caption for legacy images', () => {
        expect(resolveImageOptions({ alt: 'a cat' })).toEqual({
            span: 'normal',
            caption: 'a cat',
        })
        expect(
            resolveImageOptions({ alt: 'a cat', title: 'a sunset' })
        ).toEqual({ span: 'normal', caption: 'a cat' })
    })

    it('shows no caption for an explicit image without one', () => {
        expect(resolveImageOptions({ alt: 'a', caption: '' }).caption).toBe(
            undefined
        )
        expect(resolveImageOptions({ alt: 'a', span: 'normal' }).caption).toBe(
            undefined
        )
        expect(resolveImageOptions({ alt: 'a', title: 'normal' }).caption).toBe(
            undefined
        )
    })

    it('lets props beat the title', () => {
        expect(
            resolveImageOptions({
                caption: 'prop',
                span: 'full',
                title: 'wide | title',
            })
        ).toEqual({ span: 'full', caption: 'prop' })
    })

    it('reads span and caption from the title', () => {
        expect(resolveImageOptions({ alt: 'a', title: 'wide | x' })).toEqual({
            span: 'wide',
            caption: 'x',
        })
    })

    it('trims the caption', () => {
        expect(resolveImageOptions({ caption: '  x  ' }).caption).toBe('x')
    })

    it('treats an unknown span as normal', () => {
        expect(resolveImageOptions({ span: 'huge', alt: 'a' })).toEqual({
            span: 'normal',
            caption: undefined,
        })
    })
})

describe('imageSizesFor', () => {
    it('returns the sizes of each mode', () => {
        expect(imageSizesFor('normal', false)).toBe(
            '(min-width: 768px) 704px, calc(100vw - 40px)'
        )
        expect(imageSizesFor('wide', false)).toBe(
            '(min-width: 1136px) 1040px, 92vw'
        )
        expect(imageSizesFor('full', false)).toBe('100vw')
    })

    it('has none in fit mode', () => {
        expect(imageSizesFor('normal', true)).toBeUndefined()
    })
})

describe('buildImageMarkdown', () => {
    it('writes the keyword without a caption', () => {
        expect(
            buildImageMarkdown({ url: '/api/images/1', alt: 'a', span: 'full' })
        ).toBe('\n\n![a](/api/images/1 "full")\n\n')
    })

    it('writes the caption after the keyword', () => {
        expect(
            buildImageMarkdown({
                url: '/api/images/1',
                alt: 'a',
                span: 'wide',
                caption: 'the valley',
            })
        ).toBe('\n\n![a](/api/images/1 "wide | the valley")\n\n')
    })

    it('escapes quotes, backslashes and brackets', () => {
        const md = buildImageMarkdown({
            url: '/u',
            alt: 'a [b] \\c',
            span: 'normal',
            caption: 'say "hi" \\o/',
        })
        expect(md).toBe(
            '\n\n![a \\[b\\] \\\\c](/u "normal | say \\"hi\\" \\\\o/")\n\n'
        )
    })

    it('collapses whitespace and newlines', () => {
        const md = buildImageMarkdown({
            url: '/u',
            alt: 'a\n b',
            span: 'normal',
            caption: 'x\n\n  y',
        })
        expect(md).toBe('\n\n![a b](/u "normal | x y")\n\n')
    })

    it('round-trips the title through parseImageTitle', () => {
        const spans: ImageSpan[] = ['normal', 'wide', 'full']
        for (const span of spans) {
            for (const caption of [undefined, 'a | b', 'say "hi" \\o/']) {
                const md = buildImageMarkdown({
                    url: '/u',
                    alt: 'a',
                    span,
                    caption,
                })
                const written = /\s"((?:[^"\\]|\\.)*)"\)/.exec(md)![1]
                const title = written.replace(/\\(.)/g, '$1')
                expect(parseImageTitle(title)).toEqual(
                    caption ? { span, caption } : { span }
                )
            }
        }
    })
})

describe('imageJsxSnippet', () => {
    it('writes each span', () => {
        expect(imageJsxSnippet('normal')).toBe(
            '\n<Image src="" alt="" caption="" span="normal" />\n'
        )
        expect(imageJsxSnippet('wide')).toContain('span="wide"')
        expect(imageJsxSnippet('full')).toContain('span="full"')
    })

    it('uses single quotes for a caption with a double quote', () => {
        expect(imageJsxSnippet('wide', 'my "q" cap')).toContain(
            `caption='my "q" cap'`
        )
    })

    it('swaps double quotes when both quote types appear', () => {
        expect(imageJsxSnippet('wide', `"a" it's`)).toContain(
            `caption="”a” it's"`
        )
    })
})
