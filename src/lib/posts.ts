import {
    getAllDocuments,
    getDocumentByField,
    createDocument,
    updateDocumentByField,
    deleteDocumentByField,
    getDb,
    documentToObject,
} from './db-helpers'
import { unstable_cache } from 'next/cache'
import type { WithId, Document } from 'mongodb'

export interface PostCitation {
    author?: string
    title?: string
    url?: string
    publisher?: string
    year?: string
    note?: string
}

export interface Post {
    _id: string
    slug: string
    title: string
    content: string
    summary?: string
    publishedAt: string
    updatedAt?: string
    tags?: string[]
    author: string
    status: 'draft' | 'published'
    kudos?: number
    citation?: PostCitation
}

const COLLECTION_NAME = 'dirpost'

export async function getAllPosts(): Promise<Post[]> {
    return getAllDocuments<Post>(COLLECTION_NAME)
}

export const getAllPublishedPosts = unstable_cache(
    async (): Promise<Post[]> =>
        getAllDocuments<Post>(COLLECTION_NAME, 'publishedAt', -1, {
            status: 'published',
        }),
    ['posts-list'],
    { tags: ['posts'] },
)

export const getPostBySlug = unstable_cache(
    async (slug: string): Promise<Post | null> =>
        getDocumentByField<Post>(COLLECTION_NAME, 'slug', slug),
    ['post-by-slug'],
    { tags: ['posts'] },
)

export async function createPost(post: Omit<Post, '_id'>): Promise<Post> {
    const postWithDefaults = {
        ...post,
        status: post.status || 'draft',
    }
    return createDocument<Post>(COLLECTION_NAME, postWithDefaults, true)
}

export async function updatePost(
    slug: string,
    post: Partial<Post>
): Promise<Post | null> {
    return updateDocumentByField<Post>(COLLECTION_NAME, 'slug', slug, post, true)
}

export async function deletePost(slug: string): Promise<boolean> {
    return deleteDocumentByField(COLLECTION_NAME, 'slug', slug)
}

export type RelatedPost = Pick<Post, '_id' | 'slug' | 'title' | 'summary' | 'publishedAt' | 'author' | 'tags'>

export async function getRelatedPosts(
    tags: string[] | undefined,
    currentSlug: string
): Promise<RelatedPost[]> {
    if (!tags || tags.length === 0) return []
    const db = await getDb()
    const docs = await db
        .collection(COLLECTION_NAME)
        .find({
            tags: { $in: tags },
            slug: { $ne: currentSlug },
            status: 'published',
        })
        .project({ slug: 1, title: 1, summary: 1, publishedAt: 1, author: 1, tags: 1 })
        .sort({ publishedAt: -1 })
        .limit(3)
        .toArray()
    return docs.map((doc) => documentToObject<RelatedPost>(doc as WithId<Document>))
}
