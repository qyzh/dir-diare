import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { getStoryShare, type ShareStorySource } from '@/lib/shared/share-source'
import ArticleFooter from './article-footer'

vi.mock('./kudos-button', () => ({ default: () => <span>Kudos</span> }))
vi.mock('../share/share-story', () => ({
    default: ({ quiet, ...source }: ShareStorySource & { quiet?: boolean }) => (
        <span data-quiet={String(Boolean(quiet))}>
            {getStoryShare(source).shareUrl}
        </span>
    ),
}))

const share = (slug: string, path: string) =>
    ({ kind: 'post', slug, title: slug, path }) as const

it('retains the ArtPost source even without a journal kudos slug', () => {
    const html = renderToStaticMarkup(
        ArticleFooter({
            share: {
                kind: 'post',
                slug: 'work',
                title: 'Work',
                path: '/l/work',
            },
        })
    )
    expect(html).toContain('https://dir-diare.vercel.app/l/work')
    expect(html).not.toContain('/w/work')
    expect(html).not.toContain('Kudos')
})

it('puts what to read next between the actions and the back link', () => {
    const html = renderToStaticMarkup(
        ArticleFooter({
            slug: 'entry',
            share: share('entry', '/w/entry'),
            children: <p>Read this next</p>,
        })
    )
    const actions = html.indexOf('Kudos')
    const next = html.indexOf('Read this next')
    const back = html.indexOf('Back to journal')
    expect(actions).toBeGreaterThan(-1)
    expect(next).toBeGreaterThan(actions)
    expect(back).toBeGreaterThan(next)
})

it('files the tags as folders and keeps the share action quiet', () => {
    const html = renderToStaticMarkup(
        ArticleFooter({
            tags: ['Opini', 'Self Care'],
            slug: 'entry',
            share: share('entry', '/w/entry'),
        })
    )
    expect(html).toContain('aria-label="Post tags"')
    expect(html).toContain('href="/w/tags/opini"')
    expect(html).toContain('href="/w/tags/self-care"')
    expect(html).not.toContain('border-dashed')
    expect(html).toContain('data-quiet="true"')
})

it('writes the back link in sentence case, left aligned', () => {
    const html = renderToStaticMarkup(
        ArticleFooter({
            backHref: '/l',
            backLabel: 'Back to projects',
            share: share('work', '/l/work'),
        })
    )
    expect(html).toContain('href="/l"')
    expect(html).toContain('Back to projects')
    expect(html).not.toContain('uppercase')
    expect(html).not.toContain('text-center')
    expect(
        renderToStaticMarkup(ArticleFooter({ share: share('a', '/w/a') }))
    ).toContain('Back to journal')
})
