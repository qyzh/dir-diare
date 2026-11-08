import { artPostsApi } from '@/lib/client/admin-api'
import type { ArtPost } from '@/lib/server/content/art-posts'
import { fromDateTimeLocal, toDateTimeLocal } from '../../editor/dateTimeLocal'
import { changedDate, type AdminKind } from '../contentEditor'

export interface ArtPostFormValues {
    title: string
    slug: string
    tags: string[]
    content: string
    summary: string
    image: string
    liveUrl: string
    repoUrl: string
    /** datetime-local strings. */
    publishedAt: string
    updatedAt: string
}

export const EMPTY_ART_POST: ArtPostFormValues = {
    title: '',
    slug: '',
    tags: [],
    content: '',
    summary: '',
    image: '',
    liveUrl: '',
    repoUrl: '',
    publishedAt: '',
    updatedAt: '',
}

const titleOf = (v: { title: string }) => v.title || 'Project'

const writableFields = (v: ArtPostFormValues) => ({
    title: v.title,
    slug: v.slug,
    tags: v.tags,
    content: v.content,
    summary: v.summary,
    image: v.image,
    liveUrl: v.liveUrl,
    repoUrl: v.repoUrl,
})

/** An ArtPost appears in the admin as a "project", addressed by its slug. */
export const artPostAdmin: AdminKind<ArtPost, ArtPostFormValues> = {
    noun: 'project',
    label: 'Projects',
    paths: { list: '/x/artposts', create: '/x/artposts/create' },
    editPath: (slug) => `/x/artposts/edit/${encodeURIComponent(slug)}`,
    api: artPostsApi,
    keyOf: (artPost) => artPost.slug,
    empty: EMPTY_ART_POST,
    toValues: (artPost) => ({
        title: artPost.title,
        slug: artPost.slug,
        tags: Array.isArray(artPost.tags) ? artPost.tags : [],
        content: artPost.content,
        summary: artPost.summary || '',
        image: artPost.image || '',
        liveUrl: artPost.liveUrl || '',
        repoUrl: artPost.repoUrl || '',
        publishedAt: toDateTimeLocal(artPost.publishedAt || ''),
        updatedAt: toDateTimeLocal(artPost.updatedAt || ''),
    }),
    toCreateBody: (v) => ({
        ...writableFields(v),
        publishedAt:
            fromDateTimeLocal(v.publishedAt) ?? new Date().toISOString(),
    }),
    toUpdateBody: (v, baseline) => ({
        ...writableFields(v),
        publishedAt: changedDate(v.publishedAt, baseline.publishedAt),
        updatedAt: changedDate(v.updatedAt, baseline.updatedAt),
    }),
    // Renaming the slug moves the project to a new address.
    keyAfterSave: (v) => v.slug,
    createdMessage: (v) => `“${titleOf(v)}” created`,
    savedMessage: (v) => `“${titleOf(v)}” saved`,
}
