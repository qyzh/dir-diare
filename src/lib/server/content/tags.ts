import 'server-only'

import { unstable_cache } from 'next/cache'
import {
    getAllDocuments,
    getDocumentByField,
    makeCrud,
} from '../storage/db-helpers'
import { toSlug } from '../../shared/slug'
import {
    ContentConflictError,
    contentRecord,
    contentSlug,
    requiredText,
    textFields,
} from '../../shared/content-validation'
import {
    countPostsWithTag,
    findPublishedTagNames,
    getPublishedPostsWithTag,
    getPublishedTagNames,
    renamePostTag,
    type Post,
} from './posts'
import type { ContentKind } from '../http/content-kind'

export interface Tag {
    _id: string
    name: string
    slug: string
    description?: string
    icon?: string
    createdAt: string
}

const CACHE_TAG = 'tags'

const crud = makeCrud<Tag>('dirtags', { sort: { field: 'name', order: 1 } })

export const getAllTags = unstable_cache(
    async (): Promise<Tag[]> => getAllDocuments<Tag>('dirtags', 'name', 1),
    ['tags-list'],
    { tags: [CACHE_TAG] }
)

export const getTagBySlug = unstable_cache(
    async (slug: string): Promise<Tag | null> =>
        getDocumentByField<Tag>('dirtags', 'slug', slug),
    ['tag-by-slug'],
    { tags: [CACHE_TAG] }
)

export const getTagById = unstable_cache(
    async (id: string): Promise<Tag | null> =>
        getDocumentByField<Tag>('dirtags', '_id', id),
    ['tag-by-id'],
    { tags: [CACHE_TAG] }
)

/** A Tag page exists only while a published Post carries the Tag. */
function tagsWithPages(tags: Tag[], publishedNames: string[]): Tag[] {
    const carried = new Set(publishedNames)
    return tags.filter((tag) => carried.has(tag.name))
}

/** Tags that have a page, in name order. */
export async function getTagsWithPublishedPosts(): Promise<Tag[]> {
    const [tags, names] = await Promise.all([
        getAllTags(),
        getPublishedTagNames(),
    ])
    return tagsWithPages(tags, names)
}

/**
 * Slugs of every Tag that has a page, read straight from storage (the proxy
 * cannot use the cached reads). The proxy keeps this list for a few minutes
 * and answers any other Tag with the real 404 page.
 */
export async function listTagPageSlugs(): Promise<string[]> {
    const [tags, names] = await Promise.all([
        getAllDocuments<Tag>('dirtags', 'name', 1),
        findPublishedTagNames(),
    ])
    return tagsWithPages(tags, names).map((tag) => tag.slug)
}

/** A Tag and its published Posts, or null when the Tag has no page. */
export async function getTagPage(
    slug: string
): Promise<{ tag: Tag; posts: Post[] } | null> {
    const tag = await getTagBySlug(slug)
    if (!tag) return null
    const posts = await getPublishedPostsWithTag(tag.name)
    return posts.length > 0 ? { tag, posts } : null
}

function tagFields(name: unknown, description?: unknown, icon?: unknown) {
    const normalizedName = requiredText(name, 'name').trim()
    const fields = textFields({ description, icon }, ['description', 'icon'])
    return {
        name: normalizedName,
        slug: contentSlug(toSlug(normalizedName)),
        ...Object.fromEntries(
            Object.entries(fields).map(([key, value]) => [key, value.trim()])
        ),
    }
}

/** A slug names exactly one Tag; Posts and links resolve a Tag by it. */
async function assertSlugFree(slug: string, exceptId?: string) {
    const owner = await getDocumentByField<Tag>('dirtags', 'slug', slug)
    if (owner && owner._id !== exceptId)
        throw new ContentConflictError(
            `Another tag already uses the slug "${slug}"`
        )
}

export async function createTag(
    name: unknown,
    description?: unknown,
    icon?: unknown
): Promise<Tag> {
    const fields = tagFields(name, description, icon)
    await assertSlugFree(fields.slug)
    return crud.create({ ...fields, createdAt: new Date().toISOString() })
}

/**
 * Posts carry a Tag by name, so a rename rewrites the name on every Post
 * first. If the Tag update then fails, retrying the rename finishes it.
 */
export async function updateTag(
    id: string,
    name: unknown,
    description?: unknown,
    icon?: unknown
): Promise<Tag | null> {
    const fields = tagFields(name, description, icon)
    const existing = await getDocumentByField<Tag>('dirtags', '_id', id)
    if (!existing) return null
    await assertSlugFree(fields.slug, existing._id)
    if (existing.name !== fields.name)
        await renamePostTag(existing.name, fields.name)
    return crud.updateByField('_id', id, fields)
}

/** A Tag still carried by any Post cannot be deleted. */
export async function deleteTag(id: string): Promise<boolean> {
    const existing = await getDocumentByField<Tag>('dirtags', '_id', id)
    if (!existing) return false
    const used = await countPostsWithTag(existing.name)
    if (used > 0)
        throw new ContentConflictError(
            `Tag "${existing.name}" is used by ${used} ${used === 1 ? 'post' : 'posts'}. Remove it from them first.`
        )
    return crud.deleteByField('_id', id)
}

export const tagKind: ContentKind<Tag> = {
    noun: 'tag',
    plural: 'tags',
    param: 'id',
    cacheTag: CACHE_TAG,
    relatedCacheTags: ['posts'],
    listPath: '/w',
    detailPaths: ({ item }) => (item?.slug ? [`/w/tags/${item.slug}`] : []),
    list: () => getAllTags(),
    get: (id) => getTagById(id),
    create: (input) => {
        const body = contentRecord(input)
        return createTag(body.name, body.description, body.icon)
    },
    update: (id, input) => {
        const body = contentRecord(input)
        return updateTag(id, body.name, body.description, body.icon)
    },
    remove: deleteTag,
}
