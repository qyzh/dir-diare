import { postsApi } from '@/lib/client/admin-api'
import type { Post, PostCitation } from '@/lib/server/content/posts'
import { toDateTimeLocal } from '../../editor/dateTimeLocal'
import { changedDate, type AdminKind } from '../contentEditor'

export type PostStatus = Post['status']

export interface PostFormValues {
    title: string
    tags: string[]
    content: string
    summary: string
    status: PostStatus
    citation?: PostCitation | PostCitation[]
    /** datetime-local strings; only edited on existing posts. */
    publishedAt: string
    updatedAt: string
}

export const EMPTY_POST: PostFormValues = {
    title: '',
    tags: [],
    content: '',
    summary: '',
    status: 'draft',
    citation: undefined,
    publishedAt: '',
    updatedAt: '',
}

const titleOf = (v: { title: string }) => v.title || 'Post'

export const postAdmin: AdminKind<Post, PostFormValues> = {
    noun: 'post',
    label: 'Posts',
    paths: { list: '/x/posts', create: '/x/posts/create' },
    editPath: (slug) => `/x/posts/edit/${encodeURIComponent(slug)}`,
    api: postsApi,
    keyOf: (post) => post.slug,
    empty: EMPTY_POST,
    toValues: (post) => ({
        title: post.title,
        tags: Array.isArray(post.tags) ? post.tags : [],
        content: post.content,
        summary: post.summary || '',
        status: post.status || 'draft',
        citation: post.citation ?? undefined,
        publishedAt: toDateTimeLocal(post.publishedAt || ''),
        updatedAt: toDateTimeLocal(post.updatedAt || ''),
    }),
    toCreateBody: (v) => ({
        title: v.title,
        tags: v.tags,
        content: v.content,
        summary: v.summary,
        status: v.status,
        ...(v.citation ? { citation: v.citation } : {}),
    }),
    toUpdateBody: (v, baseline) => ({
        title: v.title,
        tags: v.tags,
        content: v.content,
        summary: v.summary,
        status: v.status,
        // null clears a removed reference; undefined would keep the old one.
        citation: v.citation ?? null,
        publishedAt: changedDate(v.publishedAt, baseline.publishedAt),
        updatedAt: changedDate(v.updatedAt, baseline.updatedAt),
    }),
    createdMessage: (v) => `“${titleOf(v)}” created`,
    savedMessage: (v) =>
        v.status === 'published'
            ? `“${titleOf(v)}” saved and live`
            : `“${titleOf(v)}” saved as draft`,
}

/**
 * Publishing or unpublishing from the list sends the whole post, because a
 * post update requires its title and content.
 */
export function postStatusChange(post: Post, status: PostStatus) {
    const publishing = status === 'published'
    return {
        body: {
            title: post.title,
            content: post.content,
            tags: post.tags || [],
            summary: post.summary || '',
            author: post.author,
            status,
        },
        failure: publishing
            ? 'Failed to publish post'
            : 'Failed to move post to draft',
        success: publishing
            ? `“${post.title}” published`
            : `“${post.title}” moved to draft`,
    }
}
