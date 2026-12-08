import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

type Probe = {
    src: string
    alt?: string
    sizes?: string
    width: number
    height: number
    style?: React.CSSProperties
}

const probe: { last: Probe | null } = { last: null }

vi.mock('@/components/ui/managed-image', () => ({
    ManagedImage: (props: Probe) => {
        probe.last = props
        return <img data-probe="" alt={props.alt} />
    },
}))

import AttractiveImage from './image'

const SRC = '/api/images/abc'

function render(props: React.ComponentProps<typeof AttractiveImage>) {
    probe.last = null
    return renderToStaticMarkup(<AttractiveImage {...props} />)
}

function figureClass(html: string): string {
    return /<figure[^>]*class="([^"]*)"/.exec(html)![1]
}

describe('AttractiveImage', () => {
    it('renders nothing without a src', () => {
        expect(render({ src: '  ', alt: 'x' })).toBe('')
        expect(render({ alt: 'x' })).toBe('')
    })

    it('keeps legacy images as they were: alt caption, column width', () => {
        const html = render({ src: SRC, alt: 'a cat' })
        expect(figureClass(html)).toBe(
            'mdx-figure my-8 grid w-full max-w-full justify-start'
        )
        expect(html).toContain('data-span="normal"')
        expect(html).toContain('<figcaption class="mdx-figure__caption">a cat')
        expect(probe.last?.sizes).toBe(
            '(min-width: 768px) 704px, calc(100vw - 40px)'
        )
    })

    it.each([
        ['wide', 'mdx-figure--wide'],
        ['full', 'mdx-figure--full'],
        ['outflow', 'mdx-figure--wide'],
    ])('renders span=%s as a breakout figure', (span, cls) => {
        const html = render({ src: SRC, alt: 'a', span })
        const classes = figureClass(html).split(' ')
        expect(classes).toContain(cls)
        expect(classes).toContain('shrink-0')
        expect(classes).not.toContain('max-w-full')
        expect(classes).not.toContain('w-full')
        expect(classes).not.toContain('my-8')
    })

    it('uses the sizes of each breakout mode', () => {
        render({ src: SRC, span: 'wide' })
        expect(probe.last?.sizes).toBe('(min-width: 1136px) 1040px, 92vw')
        render({ src: SRC, span: 'full' })
        expect(probe.last?.sizes).toBe('100vw')
    })

    it('reads span and caption from a shortcut title', () => {
        const html = render({ src: SRC, alt: 'a', title: 'full | ridge' })
        expect(figureClass(html)).toContain('mdx-figure--full')
        expect(html).toContain('>ridge</figcaption>')
    })

    it('shows the caption prop and keeps alt on the image', () => {
        const html = render({ src: SRC, caption: 'x', alt: 'y' })
        expect(html).toContain('>x</figcaption>')
        expect(html).not.toContain('>y</figcaption>')
        expect(probe.last?.alt).toBe('y')
    })

    it('shows no caption for an explicit image with alt only', () => {
        expect(render({ src: SRC, alt: 'a', span: 'wide' })).not.toContain(
            'figcaption'
        )
    })

    it('never renders the title as an HTML attribute', () => {
        const html = render({ src: SRC, alt: 'a', title: 'wide | c' })
        expect(html).not.toContain('title=')
    })

    it('fits normal images that have width and height', () => {
        const html = render({ src: SRC, alt: 'a', width: 320, height: 240 })
        expect(figureClass(html)).toContain('mdx-figure--fit')
        expect(html).toContain('w-fit')
        expect(probe.last?.sizes).toBeUndefined()
        expect(probe.last?.style?.maxWidth).toBe('min(100%, 320px)')
    })

    it('ignores the width cap for wide images', () => {
        const html = render({
            src: SRC,
            alt: 'a',
            span: 'wide',
            width: 320,
            height: 240,
        })
        expect(figureClass(html)).not.toContain('mdx-figure--fit')
        expect(html).not.toContain('w-fit')
        expect(probe.last).toMatchObject({ width: 320, height: 240 })
        expect(probe.last?.style).toMatchObject({
            width: '100%',
            height: 'auto',
        })
    })
})
