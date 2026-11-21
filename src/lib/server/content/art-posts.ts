import 'server-only'

import { unstable_cache } from 'next/cache'
import {
    getAllDocuments,
    getDb,
    getDocumentByField,
    makeCrud,
} from '../storage/db-helpers'
import { AUTHORIZED_USER } from '../../shared/constants'
import {
    contentRecord,
    requiredText,
    textFields,
    contentDate,
    contentTags,
    contentSlug,
    contentUrl,
} from '../../shared/content-validation'
import type { ContentKind } from '../http/content-kind'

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
    /** Where the project runs, when it is online. */
    liveUrl?: string
    /** Where its source lives, when it is public. */
    repoUrl?: string
}

const CACHE_TAG = 'artposts'
/** Where projects are stored; a Post slug change relinks their text. */
export const ART_POST_COLLECTION = 'dirart'
export const ART_POST_CACHE_TAG = CACHE_TAG

const crud = makeCrud<ArtPost>(ART_POST_COLLECTION, { timestamps: true })

export const getAllArtPosts = unstable_cache(
    async (): Promise<ArtPost[]> =>
        getAllDocuments<ArtPost>('dirart', 'publishedAt', -1),
    ['artposts-list'],
    { tags: [CACHE_TAG] }
)

export const getArtPostBySlug = unstable_cache(
    async (slug: string): Promise<ArtPost | null> =>
        getDocumentByField<ArtPost>('dirart', 'slug', slug),
    ['artpost-by-slug'],
    { tags: [CACHE_TAG] }
)
/**
 * Every Project slug: the addresses `/l/<slug>` can show, in one query. The
 * proxy keeps this list for a few minutes and answers any other slug with the
 * real 404 page.
 */
export async function listArtPostPageSlugs(): Promise<string[]> {
    const db = await getDb()
    const slugs: unknown[] = await db
        .collection(ART_POST_COLLECTION)
        .distinct('slug')
    return slugs.filter((slug): slug is string => typeof slug === 'string')
}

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
        ...(body.liveUrl !== undefined
            ? { liveUrl: contentUrl(body.liveUrl, 'liveUrl') }
            : {}),
        ...(body.repoUrl !== undefined
            ? { repoUrl: contentUrl(body.repoUrl, 'repoUrl') }
            : {}),
        ...(body.publishedAt !== undefined
            ? { publishedAt: contentDate(body.publishedAt, 'publishedAt') }
            : {}),
        ...(body.updatedAt !== undefined
            ? { updatedAt: contentDate(body.updatedAt, 'updatedAt') }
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

export const artPostKind: ContentKind<ArtPost> = {
    noun: 'art post',
    plural: 'art posts',
    param: 'slug',
    cacheTag: CACHE_TAG,
    listPath: '/l',
    detailPaths: ({ key }) => (key ? [`/l/${key}`] : []),
    list: () => getAllArtPosts(),
    get: (slug) => getArtPostBySlug(slug),
    create: createArtPost,
    update: updateArtPost,
    remove: deleteArtPost,
}
