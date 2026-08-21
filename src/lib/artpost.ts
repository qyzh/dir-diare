import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'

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
export const createArtPost = crud.create
export const updateArtPost = (slug: string, post: Partial<ArtPost>) =>
    crud.updateByField('slug', slug, post)
export const deleteArtPost = (slug: string) => crud.deleteByField('slug', slug)
