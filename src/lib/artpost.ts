import { makeCrud } from './db-helpers'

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

export const getAllArtPosts = crud.getAll
export const getArtPostBySlug = (slug: string) =>
    crud.getByField('slug', slug)
export const createArtPost = crud.create
export const updateArtPost = (slug: string, post: Partial<ArtPost>) =>
    crud.updateByField('slug', slug, post)
export const deleteArtPost = (slug: string) =>
    crud.deleteByField('slug', slug)