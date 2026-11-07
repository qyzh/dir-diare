import 'server-only'

import { MongoServerError } from 'mongodb'
import { getDb } from '../storage/db-helpers'
import { POST_COLLECTION, isPublishedPost } from './posts'

/** One record per reader and Post; a unique index makes giving idempotent. */
const KUDOS_COLLECTION = 'post_kudos'

/** The count on a Post and whether this reader has given kudos to it. */
export interface KudosState {
    kudos: number
    sent: boolean
}

let indexesPromise: Promise<void> | null = null

function ensureIndexes(): Promise<void> {
    if (!indexesPromise) {
        indexesPromise = (async () => {
            const db = await getDb()
            await db
                .collection(KUDOS_COLLECTION)
                .createIndex({ slug: 1, clientId: 1 }, { unique: true })
        })()
        indexesPromise.catch(() => {
            indexesPromise = null
        })
    }
    return indexesPromise
}

async function countFor(slug: string): Promise<number> {
    const db = await getDb()
    const post = await db
        .collection(POST_COLLECTION)
        .findOne({ slug }, { projection: { kudos: 1 } })
    return typeof post?.kudos === 'number' ? post.kudos : 0
}

async function hasGiven(slug: string, clientId: string): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(KUDOS_COLLECTION)
        .findOne({ slug, clientId }, { projection: { _id: 1 } })
    return Boolean(doc)
}

/** False when a record already existed (a concurrent give won). */
async function give(slug: string, clientId: string): Promise<boolean> {
    const db = await getDb()
    try {
        await db.collection(KUDOS_COLLECTION).insertOne({
            slug,
            clientId,
            createdAt: new Date().toISOString(),
        })
        return true
    } catch (err) {
        if (err instanceof MongoServerError && err.code === 11000) return false
        throw err
    }
}

/** False when there was nothing to take back (a concurrent removal won). */
async function takeBack(slug: string, clientId: string): Promise<boolean> {
    const db = await getDb()
    const result = await db
        .collection(KUDOS_COLLECTION)
        .deleteOne({ slug, clientId })
    return result.deletedCount === 1
}

/** Moves the count on the Post; it never goes below zero. */
async function adjustCount(slug: string, delta: 1 | -1): Promise<void> {
    const db = await getDb()
    const filter = delta === -1 ? { slug, kudos: { $gt: 0 } } : { slug }
    await db
        .collection(POST_COLLECTION)
        .updateOne(filter, { $inc: { kudos: delta } })
}

/**
 * The kudos a published Post shows to this reader; `clientId` is null for a
 * reader without a kudos cookie. Null when no published Post has the slug.
 */
export async function readKudos(
    slug: string,
    clientId: string | null
): Promise<KudosState | null> {
    if (!(await isPublishedPost(slug))) return null
    const kudos = await countFor(slug)
    const sent = clientId ? await hasGiven(slug, clientId) : false
    return { kudos, sent }
}

/**
 * Gives kudos, or takes it back when this reader already gave it. The count
 * moves only when the record really changed, so repeated or racing requests
 * cannot inflate it. Null when no published Post has the slug; drafts keep
 * their records but accept no kudos.
 */
export async function toggleKudos(
    slug: string,
    clientId: string
): Promise<KudosState | null> {
    if (!(await isPublishedPost(slug))) return null
    await ensureIndexes()
    let sent: boolean
    if (await hasGiven(slug, clientId)) {
        if (await takeBack(slug, clientId)) await adjustCount(slug, -1)
        sent = false
    } else {
        if (await give(slug, clientId)) await adjustCount(slug, 1)
        sent = true
    }
    return { kudos: await countFor(slug), sent }
}
