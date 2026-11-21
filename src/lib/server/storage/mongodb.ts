import 'server-only'

import {
    MongoClient,
    MongoNetworkError,
    MongoNetworkTimeoutError,
    MongoServerSelectionError,
} from 'mongodb'

declare global {
    // eslint-disable-next-line no-var
    var _mongoClientPromise: Promise<MongoClient> | undefined
}

/**
 * A healthy connect from Vercel to Atlas (same region) takes well under a
 * second. Each attempt gives up after 2 s so that all three attempts and the
 * pauses between them fit inside Vercel's 10 s function limit with room for
 * the request itself; then the caller's fallback runs instead of the function
 * being killed mid-wait.
 */
export const CLIENT_OPTIONS = {
    serverSelectionTimeoutMS: 2000,
    connectTimeoutMS: 2000,
    socketTimeoutMS: 10000,
}

/** Pauses before the 2nd and 3rd connect attempt inside one call. */
export const CONNECT_RETRY_DELAYS_MS = [250, 750]

const isTransient = (error: unknown) =>
    error instanceof MongoServerSelectionError ||
    error instanceof MongoNetworkError ||
    error instanceof MongoNetworkTimeoutError

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function connectWithRetry(uri: string): Promise<MongoClient> {
    for (let attempt = 0; ; attempt++) {
        const client = new MongoClient(uri, CLIENT_OPTIONS)
        try {
            return await client.connect()
        } catch (error) {
            await client.close().catch(() => {})
            const delay = CONNECT_RETRY_DELAYS_MS[attempt]
            if (delay === undefined || !isTransient(error)) throw error
            await sleep(delay)
        }
    }
}

/**
 * One client per process, connected on first use. A failed connect is never
 * cached, so the next call starts fresh instead of replaying the rejection.
 */
export function getMongoClient(): Promise<MongoClient> {
    if (globalThis._mongoClientPromise) return globalThis._mongoClientPromise

    const uri = process.env.MONGODB_URI
    if (!uri) {
        return Promise.reject(
            new Error('Please add your Mongo URI to .env.local')
        )
    }

    const pending = connectWithRetry(uri)
    globalThis._mongoClientPromise = pending
    pending.catch(() => {
        if (globalThis._mongoClientPromise === pending)
            globalThis._mongoClientPromise = undefined
    })
    return pending
}

/**
 * Awaitable handle kept as the default export so callers (and test mocks)
 * can keep `await clientPromise`. Nothing connects until it is awaited.
 */
const clientPromise: PromiseLike<MongoClient> = {
    then: (onFulfilled, onRejected) =>
        getMongoClient().then(onFulfilled, onRejected),
}

export default clientPromise
