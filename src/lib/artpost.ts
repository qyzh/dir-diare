import { unstable_cache } from 'next/cache'
import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { AUTHORIZED_USER } from './constants'
import {
    contentRecord,
    requiredText,
    textFields,
    contentDate,
    contentTags,
    contentSlug,
} from './content-validation'

export interface ArtPost {
    _id: string
    slug: string
    title: string
    content: string
    summary?: string
    publishedAt: string
    updatedAt?: string
    tags?: string[]
    author: string
    image?: string
}

const crud = makeCrud<ArtPost>('dirart', { timestamps: true })

export const getAllArtPosts = unstable_cache(
    async (): Promise<ArtPost[]> =>
        getAllDocuments<ArtPost>('dirart', 'publishedAt', -1),
    ['artposts-list'],
    { tags: ['artposts'] }
)

export const getArtPostBySlug = unstable_cache(
    async (slug: string): Promise<ArtPost | null> =>
        getDocumentByField<ArtPost>('dirart', 'slug', slug),
    ['artpost-by-slug'],
    { tags: ['artposts'] }
)
function artPostFields(input: unknown): Partial<ArtPost> {
    const body = contentRecord(input)
    const fields = textFields(body, ['title', 'content', 'summary', 'image'])
    if (fields.title !== undefined) requiredText(fields.title, 'title')
    if (fields.content !== undefined) requiredText(fields.content, 'content')
    return {
        ...fields,
        author: AUTHORIZED_USER,
        ...(body.slug !== undefined ? { slug: contentSlug(body.slug) } : {}),
        ...(body.tags !== undefined ? { tags: contentTags(body.tags) } : {}),
        ...(body.publishedAt !== undefined
            ? { publishedAt: contentDate(body.publishedAt, 'publishedAt') }
            : {}),
    }
}

export async function createArtPost(input: unknown): Promise<ArtPost> {
    const fields = artPostFields(input)
    return crud.create({
        ...fields,
        title: requiredText(fields.title, 'title'),
        content: requiredText(fields.content, 'content'),
        slug: contentSlug(fields.slug),
        author: AUTHORIZED_USER,
        publishedAt: fields.publishedAt ?? new Date().toISOString(),
    })
}

export const updateArtPost = async (slug: string, input: unknown) =>
    crud.updateByField('slug', slug, artPostFields(input))
export const deleteArtPost = (slug: string) => crud.deleteByField('slug', slug)
