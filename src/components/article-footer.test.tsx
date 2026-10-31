import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { getStoryShare, type ShareStorySource } from '@/lib/share-utils'
import ArticleFooter from './article-footer'

vi.mock('@/lib/tags', () => ({ getAllTags: vi.fn().mockResolvedValue([]) }))
vi.mock('./kudos-button', () => ({ default: () => <span>Kudos</span> }))
vi.mock('./share-story', () => ({
    default: (source: ShareStorySource) => (
        <span>{getStoryShare(source).shareUrl}</span>
    ),
}))

it('retains the ArtPost source even without a journal kudos slug', async () => {
    const html = renderToStaticMarkup(
        await ArticleFooter({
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
