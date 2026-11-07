import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import KudosButton from './kudos-button'

describe('KudosButton', () => {
    it('starts as an outline heart that can be pressed', () => {
        const html = renderToStaticMarkup(
            <KudosButton slug="entry" initialCount={0} />
        )
        expect(html).toContain('aria-pressed="false"')
        expect(html).toContain('aria-label="Send kudos"')
        expect(html).toContain('kudos-heart__line')
        expect(html).not.toContain('kudos-heart__fill')
        expect(html).not.toContain('is-drawing')
    })

    it('shows the count in the ink font only once there is one', () => {
        expect(
            renderToStaticMarkup(<KudosButton slug="entry" initialCount={0} />)
        ).not.toContain('reenie')
        const html = renderToStaticMarkup(
            <KudosButton slug="entry" initialCount={2} />
        )
        expect(html).toContain('reenie')
        expect(html).toContain('>2<')
    })

    it('hides the drawing from assistive tech and keeps a 44px target', () => {
        const html = renderToStaticMarkup(
            <KudosButton slug="entry" initialCount={1} />
        )
        expect(html).toContain('<svg aria-hidden="true"')
        expect(html).toContain('h-11')
        expect(html).not.toContain('neutral-')
    })
})
