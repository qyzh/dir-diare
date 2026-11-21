import { describe, expect, it } from 'vitest'
import imageLoader from './image-loader'

const id = 'a'.repeat(24)

describe('imageLoader', () => {
    it('sends uploads to the resize route at an allowed width', () => {
        expect(imageLoader({ src: `/api/images/${id}`, width: 640 })).toBe(
            `/api/images/${id}?w=640`
        )
        expect(imageLoader({ src: `/api/images/${id}`, width: 500 })).toBe(
            `/api/images/${id}?w=640`
        )
    })

    it('keeps the Unsplash query and sets size params', () => {
        const out = new URL(
            imageLoader({
                src: 'https://images.unsplash.com/photo-1?ixid=abc&w=1080&q=80',
                width: 750,
            })
        )
        expect(out.hostname).toBe('images.unsplash.com')
        expect(out.searchParams.get('ixid')).toBe('abc')
        expect(out.searchParams.get('w')).toBe('750')
        expect(out.searchParams.get('q')).toBe('75')
        expect(out.searchParams.get('auto')).toBe('format')
        expect(out.searchParams.get('fit')).toBe('max')
        expect(
            new URL(
                imageLoader({
                    src: 'https://images.unsplash.com/photo-1?fm=jpg',
                    width: 750,
                })
            ).searchParams.has('fm')
        ).toBe(false)
        expect(
            new URL(
                imageLoader({
                    src: 'https://images.unsplash.com/photo-1',
                    width: 750,
                    quality: 60,
                })
            ).searchParams.get('q')
        ).toBe('60')
    })

    it('does not resample static sprites', () => {
        expect(imageLoader({ src: '/images/x.png', width: 32 })).toBe(
            '/images/x.png?w=32'
        )
    })

    it('returns other URLs unchanged', () => {
        expect(
            imageLoader({ src: 'https://example.com/a.png', width: 32 })
        ).toBe('https://example.com/a.png')
        expect(imageLoader({ src: '/api/images/nope', width: 32 })).toBe(
            '/api/images/nope?w=32'
        )
    })
})
