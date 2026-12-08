import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Post } from '@/lib/server/content/posts'
import { JournalPostRow } from './journal-post-row'

const basePost: Post = {
    _id: 'post-1',
    slug: 'quiet-software',
    title: 'Notes on building quiet software',
    summary: 'Why small personal tools feel better.',
    content: '',
    status: 'published',
    publishedAt: '2026-04-14T00:00:00.000Z',
    author: 'qyzh',
    tags: ['craft'],
}

describe('JournalPostRow', () => {
    it('uses the constellation post-row markup without legacy journal-row classes', () => {
        const html = renderToStaticMarkup(<JournalPostRow post={basePost} />)

        expect(html).toContain('<article class="post-row group relative')
        expect(html).not.toContain('journal-row')
        expect(html).not.toContain('journal-row-dither')
    })

    it('keeps the stretched link anchored to the article rather than the title wrapper', () => {
        const html = renderToStaticMarkup(<JournalPostRow post={basePost} />)

        expect(html).toContain('href="/w/quiet-software"')
        expect(html).toContain('after:absolute after:inset-0')
        const wrapMatch = html.match(/class="([^"]*post-row-title-wrap[^"]*)"/)
        expect(wrapMatch).not.toBeNull()
        expect(wrapMatch![1].split(/\s+/)).not.toContain('relative')
    })

    it('hides decorative diamond and arrow cues from assistive technology', () => {
        const html = renderToStaticMarkup(<JournalPostRow post={basePost} />)

        expect(html).toMatch(
            /<span aria-hidden="true" class="post-row-diamond"><\/span>/
        )
        expect(html).toMatch(
            /<span aria-hidden="true" class="post-row-cue[^"]*">→<\/span>/
        )
    })

    it('renders summary when present and omits it when empty', () => {
        const withSummary = renderToStaticMarkup(
            <JournalPostRow post={basePost} />
        )
        const withoutSummary = renderToStaticMarkup(
            <JournalPostRow post={{ ...basePost, summary: '' }} />
        )

        expect(withSummary).toContain(
            '<p class="post-row-summary mt-1 max-w-[65ch] text-sm">Why small personal tools feel better.</p>'
        )
        expect(withoutSummary).not.toContain('<p ')
        expect(withoutSummary).not.toContain('post-row-summary')
    })

    it('renders tagsNode inside a raised wrapper only when provided', () => {
        const withTags = renderToStaticMarkup(
            <JournalPostRow
                post={basePost}
                tagsNode={<a href="/w/tags/craft">craft</a>}
            />
        )
        const withoutTags = renderToStaticMarkup(
            <JournalPostRow post={basePost} />
        )

        expect(withTags).toContain(
            '<div class="relative z-10"><a href="/w/tags/craft">craft</a></div>'
        )
        expect(withoutTags).not.toContain('relative z-10')
    })
})
