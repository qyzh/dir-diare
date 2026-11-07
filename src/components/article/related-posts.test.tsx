import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { RelatedPost } from '@/lib/server/content/posts'
import RelatedPosts, { relatedCommand, sharedTags } from './related-posts'

const post = (over: Partial<RelatedPost>): RelatedPost => ({
    _id: 'id',
    slug: 'monet-not-money',
    title: 'Monet, Not Money',
    summary: '',
    publishedAt: '2025-06-10',
    author: 'qyzh',
    tags: ['Opini', 'Bacotan'],
    ...over,
})

describe('relatedCommand', () => {
    it('names the real query: posts that carry the current post’s tags', () => {
        expect(relatedCommand(['Opini'])).toBe('grep -l opini ~/w/*')
        expect(relatedCommand(['Opini', 'Bacotan'])).toBe(
            "grep -lE 'opini|bacotan' ~/w/*"
        )
        expect(relatedCommand(['Opini', 'opini'])).toBe('grep -l opini ~/w/*')
    })

    it('falls back to a plain listing without tags', () => {
        expect(relatedCommand()).toBe('ls -t ~/w')
        expect(relatedCommand([])).toBe('ls -t ~/w')
    })
})

describe('sharedTags', () => {
    it('keeps only the tags the reader is already on', () => {
        expect(sharedTags(post({}), ['Bacotan'])).toEqual(['bacotan'])
        expect(sharedTags(post({}), ['Love'])).toEqual([])
    })

    it('lists every tag when the current ones are unknown', () => {
        expect(sharedTags(post({}))).toEqual(['opini', 'bacotan'])
        expect(sharedTags(post({ tags: undefined }))).toEqual([])
    })
})

describe('RelatedPosts', () => {
    it('renders nothing without related posts', () => {
        expect(renderToStaticMarkup(<RelatedPosts posts={[]} />)).toBe('')
    })

    it('introduces the list with a handwritten note that is its heading', () => {
        const html = renderToStaticMarkup(
            <RelatedPosts posts={[post({})]} tags={['Opini']} />
        )
        expect(html).toContain('aria-labelledby="related-posts-heading"')
        expect(html).toMatch(
            /<h2 id="related-posts-heading"[^>]*>more like this<\/h2>/
        )
        expect(html).not.toContain('uppercase')
    })

    it('counts the posts and links each row to its entry', () => {
        const html = renderToStaticMarkup(
            <RelatedPosts
                posts={[
                    post({}),
                    post({
                        slug: 'hello-w',
                        title: 'Hello World!',
                        tags: ['Opini'],
                    }),
                ]}
                tags={['Opini', 'Bacotan']}
            />
        )
        expect(html).toContain('2 posts')
        expect(html).toContain('href="/w/monet-not-money"')
        expect(html).toContain('href="/w/hello-w"')
        expect(html).toContain('dateTime="2025-06-10"')
        expect(html).toContain('opini, bacotan')
        expect(html).toContain('opini|bacotan')
    })

    it('uses the singular for one post and hides the decoration from readers', () => {
        const html = renderToStaticMarkup(
            <RelatedPosts posts={[post({})]} tags={['Opini']} />
        )
        expect(html).toContain('1 post<')
        expect(html).not.toContain('1 posts')
        expect(html).toContain('alt=""')
        expect(
            html.match(/aria-hidden="true"/g)?.length
        ).toBeGreaterThanOrEqual(4)
    })

    it('shows only the tags a row shares with the current post', () => {
        const html = renderToStaticMarkup(
            <RelatedPosts
                posts={[post({ slug: 'a', tags: ['Opini', 'Love'] })]}
                tags={['Opini']}
            />
        )
        expect(html).toContain('>opini<')
        expect(html).not.toContain('love')
    })
})
