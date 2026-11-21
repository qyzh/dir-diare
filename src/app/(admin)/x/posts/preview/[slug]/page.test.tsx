import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement, ReactNode } from 'react'
import PostPreviewPage, { generateMetadata } from './page'
import PostRenderer from '@/components/article/post-renderer'

const mocks = vi.hoisted(() => ({
    requireAdminSession: vi.fn(),
    getViewer: vi.fn(),
    getVisiblePost: vi.fn(),
    getRelatedPosts: vi.fn(),
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND')
    }),
}))

vi.mock('@/lib/server/auth/admin-auth', () => ({
    requireAdminSession: mocks.requireAdminSession,
    getViewer: mocks.getViewer,
}))
vi.mock('@/lib/server/content/posts', () => ({
    getVisiblePost: mocks.getVisiblePost,
    getRelatedPosts: mocks.getRelatedPosts,
}))
vi.mock('next/navigation', () => ({ notFound: mocks.notFound }))
vi.mock('@/components/article/post-renderer', () => ({ default: () => null }))
vi.mock('@/components/shell/site-shell', () => ({ default: () => null }))

const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

/** The first element of the given component type in a rendered tree. */
function findElement(
    node: ReactNode,
    type: unknown
): ReactElement<Record<string, unknown>> | null {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
        for (const child of node) {
            const found = findElement(child, type)
            if (found) return found
        }
        return null
    }
    const element = node as ReactElement<{ children?: ReactNode }>
    if (element.type === type) return element
    return findElement(element.props?.children, type)
}

beforeEach(() => {
    vi.clearAllMocks()
    mocks.getRelatedPosts.mockResolvedValue([])
    mocks.getViewer.mockResolvedValue({ isAdmin: true })
})

describe('admin Post preview page', () => {
    it('requires an admin session and loads the Post as an admin viewer', async () => {
        mocks.getVisiblePost.mockResolvedValue({
            slug: 'wip',
            title: 'Wip',
            tags: [],
            status: 'draft',
        })
        await PostPreviewPage(params('wip'))
        expect(mocks.requireAdminSession).toHaveBeenCalledWith(
            '/x/posts/preview/wip'
        )
        expect(mocks.getVisiblePost).toHaveBeenCalledWith('wip', {
            isAdmin: true,
        })
    })

    it('answers not found for a missing slug', async () => {
        mocks.getVisiblePost.mockResolvedValue(null)
        await expect(PostPreviewPage(params('nope'))).rejects.toThrow(
            'NEXT_NOT_FOUND'
        )
        expect(mocks.notFound).toHaveBeenCalled()
    })

    it('marks a draft as a draft preview and a published Post as not', async () => {
        const post = { slug: 'wip', title: 'Wip', tags: ['a'], status: 'draft' }
        mocks.getVisiblePost.mockResolvedValue(post)
        const draft = findElement(
            await PostPreviewPage(params('wip')),
            PostRenderer
        )
        expect(draft?.props).toMatchObject({
            post,
            isDraftPreview: true,
        })
        expect(mocks.getRelatedPosts).toHaveBeenCalledWith(['a'], 'wip')

        mocks.getVisiblePost.mockResolvedValue({ ...post, status: 'published' })
        const published = findElement(
            await PostPreviewPage(params('wip')),
            PostRenderer
        )
        expect(published?.props.isDraftPreview).toBe(false)
    })

    it('titles the page after the Post and keeps it out of search', async () => {
        mocks.getVisiblePost.mockResolvedValue({ title: 'Wip' })
        expect(await generateMetadata(params('wip'))).toEqual({
            title: 'Wip',
            robots: { index: false, follow: false },
        })
        mocks.getVisiblePost.mockResolvedValue(null)
        expect(await generateMetadata(params('nope'))).toMatchObject({
            title: 'Preview',
        })
    })

    it('never reads a draft title for a non-admin viewer', async () => {
        mocks.getViewer.mockResolvedValue({ isAdmin: false })
        mocks.getVisiblePost.mockResolvedValue({ title: 'Secret draft' })
        expect(await generateMetadata(params('wip'))).toEqual({
            title: 'Preview',
            robots: { index: false, follow: false },
        })
        expect(mocks.getVisiblePost).not.toHaveBeenCalled()
    })
})
