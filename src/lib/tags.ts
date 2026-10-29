import { unstable_cache } from 'next/cache'
import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { toTagSlug } from './tag-slug'
import {
    contentRecord,
    contentSlug,
    requiredText,
    textFields,
} from './content-validation'
import type { ContentKind } from './content-kind'

export { toTagSlug } from './tag-slug'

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

function tagFields(name: unknown, description?: unknown, icon?: unknown) {
    const normalizedName = requiredText(name, 'name').trim()
    const fields = textFields({ description, icon }, ['description', 'icon'])
    return {
        name: normalizedName,
        slug: contentSlug(toTagSlug(normalizedName)),
        ...Object.fromEntries(
            Object.entries(fields).map(([key, value]) => [key, value.trim()])
        ),
    }
}

export async function createTag(
    name: unknown,
    description?: unknown,
    icon?: unknown
): Promise<Tag> {
    const now = new Date().toISOString()
    return crud.create({
        ...tagFields(name, description, icon),
        createdAt: now,
    })
}

export async function updateTag(
    id: string,
    name: unknown,
    description?: unknown,
    icon?: unknown
): Promise<Tag | null> {
    return crud.updateByField('_id', id, tagFields(name, description, icon))
}

export const deleteTag = (id: string) => crud.deleteByField('_id', id)

export const tagKind: ContentKind<Tag> = {
    noun: 'tag',
    plural: 'tags',
    param: 'id',
    cacheTag: CACHE_TAG,
    listPath: '/w',
    detailPaths: ({ item }) => (item?.slug ? [`/w/tags/${item.slug}`] : []),
    list: () => getAllTags(),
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
