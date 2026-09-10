import {
    getAllDocuments,
    getDocumentByField,
    createDocument,
    updateDocumentByField,
    deleteDocumentByField,
    getDb,
    documentToObject,
    makeCrud,
} from './db-helpers'
import { unstable_cache } from 'next/cache'
import type { WithId, Document } from 'mongodb'
import { MAX_RELATED_POSTS } from './constants'

export type { PostCitation } from './citations'
export { normalizeCitations, hasCitationData } from './citations'
import type { PostCitation } from './citations'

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
    citation?: PostCitation | PostCitation[]
}

const COLLECTION_NAME = 'dirpost'

const crud = makeCrud<Post>(COLLECTION_NAME, { timestamps: true })

export const getAllPosts = crud.getAll
export const updatePost = (slug: string, post: Partial<Post>) =>
    crud.updateByField('slug', slug, post)
export const deletePost = (slug: string) => crud.deleteByField('slug', slug)

export const getAllPublishedPosts = unstable_cache(
    async (): Promise<Post[]> =>
        getAllDocuments<Post>(COLLECTION_NAME, 'publishedAt', -1, {
            status: 'published',
        }),
    ['posts-list'],
    { tags: ['posts'] }
)

export const getPostBySlug = unstable_cache(
    async (slug: string): Promise<Post | null> =>
        getDocumentByField<Post>(COLLECTION_NAME, 'slug', slug),
    ['post-by-slug'],
    { tags: ['posts'] }
)

export async function createPost(post: Omit<Post, '_id'>): Promise<Post> {
    const postWithDefaults = {
        ...post,
        status: post.status || 'draft',
    }
    return createDocument<Post>(COLLECTION_NAME, postWithDefaults, true)
}

export type RelatedPost = Pick<
    Post,
    '_id' | 'slug' | 'title' | 'summary' | 'publishedAt' | 'author' | 'tags'
>

export const getRelatedPosts = unstable_cache(
    async (
        tags: string[] | undefined,
        currentSlug: string
    ): Promise<RelatedPost[]> => {
        if (!tags || tags.length === 0) return []
        const db = await getDb()
        const docs = await db
            .collection(COLLECTION_NAME)
            .find({
                tags: { $in: tags },
                slug: { $ne: currentSlug },
                status: 'published',
            })
            .project({
                slug: 1,
                title: 1,
                summary: 1,
                publishedAt: 1,
                author: 1,
                tags: 1,
            })
            .sort({ publishedAt: -1 })
            .limit(MAX_RELATED_POSTS)
            .toArray()
        return docs.map((doc) =>
            documentToObject<RelatedPost>(doc as WithId<Document>)
        )
    },
    ['related-posts'],
    { tags: ['posts'] }
)
