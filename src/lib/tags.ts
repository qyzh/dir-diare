import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'
import { toTagSlug } from './tag-slug'

export { toTagSlug } from './tag-slug'

export interface Tag {
    _id: string
    name: string
    slug: string
    description?: string
    icon?: string
    createdAt: string
}

const crud = makeCrud<Tag>('dirtags', { sort: { field: 'name', order: 1 } })

export const getAllTags = unstable_cache(
    async (): Promise<Tag[]> => getAllDocuments<Tag>('dirtags', 'name', 1),
    ['tags-list'],
    { tags: ['tags'] }
)

export const getTagBySlug = unstable_cache(
    async (slug: string): Promise<Tag | null> =>
        getDocumentByField<Tag>('dirtags', 'slug', slug),
    ['tag-by-slug'],
    { tags: ['tags'] }
)

function slugify(name: string): string {
    return toTagSlug(name)
}

export async function createTag(
    name: string,
    description?: string,
    icon?: string
): Promise<Tag> {
    const now = new Date().toISOString()
    return crud.create({
        name,
        slug: slugify(name),
        description,
        icon,
        createdAt: now,
    })
}

export async function updateTag(
    id: string,
    name: string,
    description?: string,
    icon?: string
): Promise<Tag | null> {
    return crud.updateByField('_id', id, {
        name,
        slug: slugify(name),
        description,
        icon,
    })
}

export const deleteTag = (id: string) => crud.deleteByField('_id', id)
