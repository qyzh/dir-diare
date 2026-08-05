import { makeCrud } from './db-helpers'

export interface Tag {
    _id: string
    name: string
    slug: string
    description?: string
    icon?: string
    createdAt: string
}

const crud = makeCrud<Tag>('dirtags', { sort: { field: 'name', order: 1 } })

export const getAllTags = crud.getAll
export const getTagBySlug = (slug: string) => crud.getByField('slug', slug)

function slugify(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export async function createTag(
    name: string,
    description?: string,
    icon?: string
): Promise<Tag> {
    const now = new Date().toISOString()
    return crud.create({ name, slug: slugify(name), description, icon, createdAt: now })
}

export async function updateTag(
    id: string,
    name: string,
    description?: string,
    icon?: string
): Promise<Tag | null> {
    return crud.updateByField('_id', id, { name, slug: slugify(name), description, icon })
}

export const deleteTag = (id: string) => crud.deleteByField('_id', id)