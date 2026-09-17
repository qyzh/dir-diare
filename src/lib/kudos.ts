import { MongoServerError } from 'mongodb'
import { getDb } from './db-helpers'

const DIRPOST_COLLECTION = 'dirpost'
const POST_KUDOS_COLLECTION = 'post_kudos'

let indexesPromise: Promise<void> | null = null

export function ensureKudosIndexes(): Promise<void> {
    if (!indexesPromise) {
        indexesPromise = (async () => {
            const db = await getDb()
            await db
                .collection(POST_KUDOS_COLLECTION)
                .createIndex({ slug: 1, clientId: 1 }, { unique: true })
        })()
        indexesPromise.catch(() => {
            indexesPromise = null
        })
    }
    return indexesPromise
}

export async function postExists(slug: string): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(DIRPOST_COLLECTION)
        .findOne({ slug }, { projection: { _id: 1 } })
    return Boolean(doc)
}

export async function publishedPostExists(slug: string): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(DIRPOST_COLLECTION)
        .findOne({ slug, status: 'published' }, { projection: { _id: 1 } })
    return Boolean(doc)
}

export async function getKudosCount(slug: string): Promise<number> {
    const db = await getDb()
    const post = await db
        .collection(DIRPOST_COLLECTION)
        .findOne({ slug }, { projection: { kudos: 1 } })
    return typeof post?.kudos === 'number' ? post.kudos : 0
}

export async function hasGivenKudos(
    slug: string,
    clientId: string
): Promise<boolean> {
    const db = await getDb()
    const doc = await db
        .collection(POST_KUDOS_COLLECTION)
        .findOne({ slug, clientId }, { projection: { _id: 1 } })
    return Boolean(doc)
}

export async function giveKudosRecord(
    slug: string,
    clientId: string
): Promise<boolean> {
    const db = await getDb()
    try {
        await db.collection(POST_KUDOS_COLLECTION).insertOne({
            slug,
            clientId,
            createdAt: new Date().toISOString(),
        })
        return true
    } catch (err) {
        if (err instanceof MongoServerError && err.code === 11000) {
            return false
        }
        throw err
    }
}

export async function removeKudosRecord(
    slug: string,
    clientId: string
): Promise<boolean> {
    const db = await getDb()
    const result = await db
        .collection(POST_KUDOS_COLLECTION)
        .deleteOne({ slug, clientId })
    return result.deletedCount === 1
}

export async function adjustKudosCount(
    slug: string,
    delta: 1 | -1
): Promise<void> {
    const db = await getDb()
    const filter = delta === -1 ? { slug, kudos: { $gt: 0 } } : { slug }
    await db.collection(DIRPOST_COLLECTION).updateOne(filter, {
        $inc: { kudos: delta },
    })
}
