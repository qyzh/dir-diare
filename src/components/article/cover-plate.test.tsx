import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CoverPlate } from './cover-plate'

const meta = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/server/storage/images', () => ({
    getImageMetaForSrc: meta.get,
}))
const render = async (props: Parameters<typeof CoverPlate>[0]) =>
    renderToStaticMarkup(await CoverPlate(props))

describe('CoverPlate', () => {
    it('renders nothing without a cover', async () => {
        expect(await render({ alt: 'Work' })).toBe('')
        expect(await render({ src: '', alt: 'Work' })).toBe('')
    })

    it('pins the cover whole on a plate with four corner marks', async () => {
        const html = await render({
            src: '/images/art/item.png',
            alt: 'Items page',
        })
        expect(html).toContain('class="cover-plate"')
        expect(html).toContain('alt="Items page"')
        expect(html).toContain('object-contain')
        expect(html.match(/cover-plate-cross/g)).toHaveLength(4)
        for (const corner of ['tl', 'tr', 'bl', 'br'])
            expect(html).toContain(`data-corner="${corner}"`)
    })

    it('keeps the decorative sheet and marks out of the accessibility tree', async () => {
        const html = await render({
            src: '/images/art/item.png',
            alt: 'Items page',
        })
        expect(html).toContain('aria-hidden="true" class="cover-sheet"')
        expect(
            html.match(/aria-hidden="true"/g)?.length
        ).toBeGreaterThanOrEqual(5)
    })

    it('shows the stored blur preview and starts loading', async () => {
        meta.get.mockResolvedValueOnce({
            width: 10,
            height: 5,
            blurDataURL: 'data:image/webp;base64,AAAA',
        })
        const html = await render({
            src: '/api/images/aaaaaaaaaaaaaaaaaaaaaaaa',
            alt: 'Items page',
        })
        expect(html).toContain('data:image/webp;base64,AAAA')
        expect(html).toContain('data-load="loading"')
    })
})
