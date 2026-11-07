import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ArticleTags from './article-tags'

describe('ArticleTags', () => {
    it('renders nothing without tags', () => {
        expect(renderToStaticMarkup(<ArticleTags tags={[]} />)).toBe('')
    })

    it('lists each tag as a folder that links to its page', () => {
        const html = renderToStaticMarkup(
            <ArticleTags tags={['Opini', 'Self Care']} />
        )
        expect(html).toContain('href="/w/tags/opini"')
        expect(html).toContain('href="/w/tags/self-care"')
        expect(html).toContain('title="Self Care"')
        expect(html).toContain('>opini<')
        expect(html).toContain('>self-care<')
        expect(html.match(/<li/g)).toHaveLength(2)
    })

    it('keeps the folder and the slashes out of the accessibility tree', () => {
        const html = renderToStaticMarkup(<ArticleTags tags={['Opini']} />)
        expect(html).toContain('<svg aria-hidden="true"')
        expect(html).toContain('aria-hidden="true" class="text-accent-dim">/')
        expect(html).not.toContain('uppercase')
    })
})
