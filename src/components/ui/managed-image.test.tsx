import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ManagedImage } from './managed-image'

// The failure tile and retry need a DOM and events; the repo has no jsdom
// setup, so only the server-rendered states are covered here.
describe('ManagedImage', () => {
    it('fades in from a quiet state when no preview is stored', () => {
        const html = renderToStaticMarkup(
            <ManagedImage src="/images/a.png" alt="A" width={40} height={20} />
        )
        expect(html).toContain('img-fade')
        expect(html).toContain('data-load="loading"')
    })

    it('uses the stored blur preview instead of fading', () => {
        const html = renderToStaticMarkup(
            <ManagedImage
                src="/images/a.png"
                alt="A"
                width={40}
                height={20}
                blurDataURL="data:image/webp;base64,AAAA"
            />
        )
        expect(html).toContain('data:image/webp;base64,AAAA')
        expect(html).not.toContain('img-fade')
    })

    it('can skip the fade for callers that animate opacity themselves', () => {
        const html = renderToStaticMarkup(
            <ManagedImage src="/images/a.png" alt="" fill fade={false} />
        )
        expect(html).not.toContain('img-fade')
    })
})
