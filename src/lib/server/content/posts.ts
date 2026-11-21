import 'server-only'

import { unstable_cache } from 'next/cache'
import type { WithId, Document } from 'mongodb'
import {
    getAllDocuments,
    getDocumentByField,
    createDocument,
    getDb,
    documentToObject,
    makeCrud,
} from '../storage/db-helpers'
import { AUTHORIZED_USER, MAX_RELATED_POSTS } from '../../shared/constants'
import {
    ContentConflictError,
    ContentValidationError,
    contentRecord,
    requiredText,
    textFields,
    contentDate,
    contentTags,
    contentSlug,
    normalizedSlug,
} from '../../shared/content-validation'
import { parseCitations } from '../../shared/citations'
import { escapeRegExp, linksToPost, relinkPost } from '../../shared/post-links'
import { toSlug } from '../../shared/slug'
import { ART_POST_CACHE_TAG, ART_POST_COLLECTION } from './art-posts'
import type { ContentKind, Viewer } from '../http/content-kind'
import type { PostCitation } from '../../shared/citations'

export type { PostCitation } from '../../shared/citations'
export { normalizeCitations, hasCitationData } from '../../shared/citations'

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
    citation?: PostCitation | PostCitation[] | null
}

const COLLECTION_NAME = 'dirpost'
/** Where Posts are stored; kudos keeps its count on the Post document. */
export const POST_COLLECTION = COLLECTION_NAME
/**
 * One kudos record per reader and Post, keyed by the Post's slug; a unique
 * index there makes giving idempotent.
 */
export const KUDOS_COLLECTION = 'post_kudos'
const CACHE_TAG = 'posts'

const crud = makeCrud<Post>(COLLECTION_NAME, { timestamps: true })

/** A slug names exactly one Post; `/w/<slug>` and kudos records resolve it. */
async function assertSlugFree(slug: string): Promise<void> {
    if (await postPageExists(slug))
        throw new ContentConflictError(
            `Another post already uses the address /w/${slug}`
        )
}

/**
 * Updates a Post. A `slug` that differs from the current one moves the Post
 * to a new address: it is normalized with the shared slug rule and must be
 * free. The old address is not kept, so `/w/<old>` answers 404 from then on;
 * kudos records and links in Posts and projects follow the Post to its new
 * slug. A `slug` equal to the current one is ignored, so an older address
 * that predates the slug rule survives an ordinary save.
 */
export async function updatePost(
    slug: string,
    input: unknown
): Promise<Post | null> {
    const body = contentRecord(input)
    const fields = postFields(body)
    const nextSlug =
        body.slug === undefined || body.slug === slug
            ? slug
            : normalizedSlug(body.slug)
    if (nextSlug === slug) return crud.updateByField('slug', slug, fields)
    if (!(await postPageExists(slug))) return null
    await assertSlugFree(nextSlug)
    const updated = await crud.updateByField('slug', slug, {
        ...fields,
        slug: nextSlug,
    })
    if (updated) await movePostReferences(slug, nextSlug)
    return updated
}

/**
 * Points what still names `/w/<from>` at `/w/<to>`: the readers' kudos
 * records, and links in the text and summary of every Post and project.
 * Kudos records left under `to` by a deleted Post are dropped first; no Post
 * owned them, and keeping them would mark those readers as having given
 * kudos to this one.
 */
async function movePostReferences(from: string, to: string): Promise<void> {
    const db = await getDb()
    const kudos = db.collection(KUDOS_COLLECTION)
    await kudos.deleteMany({ slug: to })
    await kudos.updateMany({ slug: from }, { $set: { slug: to } })
    await Promise.all(
        [COLLECTION_NAME, ART_POST_COLLECTION].map((name) =>
            relinkCollection(name, from, to)
        )
    )
}

async function relinkCollection(
    name: string,
    from: string,
    to: string
): Promise<void> {
    const db = await getDb()
    const collection = db.collection(name)
    const mention = { $regex: escapeRegExp(`/w/${from}`) }
    const docs = await collection
        .find(
            { $or: [{ content: mention }, { summary: mention }] },
            { projection: { content: 1, summary: 1 } }
        )
        .toArray()
    for (const doc of docs) {
        const changes: Record<string, string> = {}
        for (const field of ['content', 'summary'] as const) {
            const text = doc[field]
            if (typeof text === 'string' && linksToPost(text, from))
                changes[field] = relinkPost(text, from, to)
        }
        if (Object.keys(changes).length > 0)
            await collection.updateOne({ _id: doc._id }, { $set: changes })
    }
}

export const deletePost = (slug: string) => crud.deleteByField('slug', slug)

export const getAllPublishedPosts = unstable_cache(
    async (): Promise<Post[]> =>
        getAllDocuments<Post>(COLLECTION_NAME, 'publishedAt', -1, {
            status: 'published',
        }),
    ['posts-list'],
    { tags: [CACHE_TAG] }
)

const readPostBySlug = unstable_cache(
    async (slug: string): Promise<Post | null> =>
        getDocumentByField<Post>(COLLECTION_NAME, 'slug', slug),
    ['post-by-slug'],
    { tags: [CACHE_TAG] }
)

/**
 * Whether `/w/<slug>` can show anything: a Post with this slug exists, draft or
 * published. Drafts count because an admin viewer may open one; the page still
 * hides a draft from everyone else. The proxy uses this to answer a slug that
 * matches nothing with the real 404 page.
 */
export async function postPageExists(slug: string): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(COLLECTION_NAME)
        .findOne({ slug }, { projection: { _id: 1 } })
    return doc !== null
}

/**
 * Every published Post slug: the addresses `/w/<slug>` can show, in one
 * query. A draft has no public page, so its address gets the real 404. The
 * proxy keeps this list for a few minutes.
 */
export async function listPostPageSlugs(): Promise<string[]> {
    const db = await getDb()
    const slugs: unknown[] = await db
        .collection(COLLECTION_NAME)
        .distinct('slug', { status: 'published' })
    return slugs.filter((slug): slug is string => typeof slug === 'string')
}

/** Whether a published Post has this slug; drafts do not count. */
export async function isPublishedPost(slug: string): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(COLLECTION_NAME)
        .findOne({ slug, status: 'published' }, { projection: { _id: 1 } })
    return doc !== null
}

/**
 * The published Post with this slug, or `null` for a draft or a missing slug.
 * The public page reads this, so it needs no Viewer and never touches cookies.
 */
export async function getPublishedPost(slug: string): Promise<Post | null> {
    const post = await readPostBySlug(slug)
    return post?.status === 'published' ? post : null
}

/**
 * The only reads that may return a draft. A draft is visible to admin
 * viewers alone; any other viewer gets the published list or `null`.
 */
export async function getVisiblePosts(viewer: Viewer): Promise<Post[]> {
    return viewer.isAdmin ? crud.getAll() : getAllPublishedPosts()
}

export async function getVisiblePost(
    slug: string,
    viewer: Viewer
): Promise<Post | null> {
    const post = await readPostBySlug(slug)
    return post && (post.status === 'published' || viewer.isAdmin) ? post : null
}

function postFields(
    input: unknown
): Partial<Post> & { title: string; content: string; author: string } {
    const body = contentRecord(input)
    const status = body.status
    if (status !== undefined && status !== 'draft' && status !== 'published')
        throw new ContentValidationError('status must be draft or published')
    return {
        ...textFields(body, ['summary']),
        title: requiredText(body.title, 'title'),
        content: requiredText(body.content, 'content'),
        author: AUTHORIZED_USER,
        ...(status !== undefined ? { status } : {}),
        ...(body.tags !== undefined ? { tags: contentTags(body.tags) } : {}),
        ...(body.publishedAt !== undefined && body.publishedAt !== ''
            ? { publishedAt: contentDate(body.publishedAt, 'publishedAt') }
            : {}),
        ...(body.updatedAt !== undefined
            ? { updatedAt: contentDate(body.updatedAt, 'updatedAt') }
            : {}),
        ...(body.citation !== undefined
            ? { citation: parseCitations(body.citation) }
            : {}),
    }
}

/**
 * A title with no letters or digits (only emoji, say) still gets an address,
 * so writing is never blocked: `post-20261107-183005` in UTC.
 */
export function fallbackSlug(now: Date): string {
    const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15)
    return `post-${stamp.replace('T', '-')}`
}

export async function createPost(input: unknown): Promise<Post> {
    const body = contentRecord(input)
    const fields = postFields(body)
    const generatedSlug = toSlug(fields.title) || fallbackSlug(new Date())
    const postWithDefaults = {
        ...fields,
        slug:
            body.slug === undefined || body.slug === ''
                ? contentSlug(generatedSlug)
                : normalizedSlug(body.slug),
        publishedAt: fields.publishedAt ?? new Date().toISOString(),
        status: fields.status ?? 'draft',
        summary: fields.summary ?? '',
        tags: fields.tags ?? [],
    }
    await assertSlugFree(postWithDefaults.slug)
    return createDocument<Post>(COLLECTION_NAME, postWithDefaults, true)
}

/** Published Posts that carry this Tag name, newest first. */
export const getPublishedPostsWithTag = unstable_cache(
    async (name: string): Promise<Post[]> =>
        getAllDocuments<Post>(COLLECTION_NAME, 'publishedAt', -1, {
            status: 'published',
            tags: name,
        }),
    ['posts-with-tag'],
    { tags: [CACHE_TAG] }
)

/**
 * Every Tag name that at least one published Post carries, read straight from
 * storage. `getPublishedTagNames` is the cached read for pages.
 */
export async function findPublishedTagNames(): Promise<string[]> {
    const db = await getDb()
    return db
        .collection(COLLECTION_NAME)
        .distinct('tags', { status: 'published' })
}

/** Every Tag name that at least one published Post carries. */
export const getPublishedTagNames = unstable_cache(
    findPublishedTagNames,
    ['published-tag-names'],
    { tags: [CACHE_TAG] }
)

/** Number of Posts, draft or published, that carry this tag name. */
export async function countPostsWithTag(name: string): Promise<number> {
    const db = await getDb()
    return db.collection(COLLECTION_NAME).countDocuments({ tags: name })
}

/** Rewrites a tag name on every Post that carries it, dropping duplicates. */
export async function renamePostTag(from: string, to: string): Promise<void> {
    const db = await getDb()
    await db.collection(COLLECTION_NAME).updateMany({ tags: from }, [
        {
            $set: {
                tags: {
                    $reduce: {
                        input: {
                            $map: {
                                input: '$tags',
                                as: 'tag',
                                in: {
                                    $cond: [
                                        { $eq: ['$$tag', from] },
                                        to,
                                        '$$tag',
                                    ],
                                },
                            },
                        },
                        initialValue: [],
                        in: {
                            $cond: [
                                { $in: ['$$this', '$$value'] },
                                '$$value',
                                { $concatArrays: ['$$value', ['$$this']] },
                            ],
                        },
                    },
                },
            },
        },
    ])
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
    { tags: [CACHE_TAG] }
)

export const postKind: ContentKind<Post> = {
    noun: 'post',
    plural: 'posts',
    param: 'slug',
    cacheTag: CACHE_TAG,
    // A slug change can relink a project's text.
    relatedCacheTags: [ART_POST_CACHE_TAG],
    listPath: '/w',
    // The old and the new address, when an update moved the Post.
    detailPaths: ({ key, item }) =>
        [...new Set([key, item?.slug])]
            .filter((slug): slug is string => Boolean(slug))
            .map((slug) => `/w/${slug}`),
    list: getVisiblePosts,
    get: getVisiblePost,
    create: createPost,
    update: updatePost,
    remove: deletePost,
}
