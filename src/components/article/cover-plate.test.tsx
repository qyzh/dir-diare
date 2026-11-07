import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CoverPlate } from './cover-plate'

describe('CoverPlate', () => {
    it('renders nothing without a cover', () => {
        expect(renderToStaticMarkup(<CoverPlate alt="Work" />)).toBe('')
        expect(renderToStaticMarkup(<CoverPlate src="" alt="Work" />)).toBe('')
    })

    it('pins the cover whole on a plate with four corner marks', () => {
        const html = renderToStaticMarkup(
            <CoverPlate src="/images/art/item.png" alt="Items page" />
        )
        expect(html).toContain('class="cover-plate"')
        expect(html).toContain('alt="Items page"')
        expect(html).toContain('object-contain')
        expect(html.match(/cover-plate-cross/g)).toHaveLength(4)
        for (const corner of ['tl', 'tr', 'bl', 'br'])
            expect(html).toContain(`data-corner="${corner}"`)
    })

    it('keeps the decorative sheet and marks out of the accessibility tree', () => {
        const html = renderToStaticMarkup(
            <CoverPlate src="/images/art/item.png" alt="Items page" />
        )
        expect(html).toContain('aria-hidden="true" class="cover-sheet"')
        expect(
            html.match(/aria-hidden="true"/g)?.length
        ).toBeGreaterThanOrEqual(5)
    })
})
