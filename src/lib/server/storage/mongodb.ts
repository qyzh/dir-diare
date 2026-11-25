import 'server-only'

import {
    MongoClient,
    MongoNetworkError,
    MongoNetworkTimeoutError,
    MongoServerSelectionError,
    type MongoClientOptions,
} from 'mongodb'

declare global {
    // eslint-disable-next-line no-var
    var _mongoClientPromise: Promise<MongoClient> | undefined
}

/**
 * Total connect budget on Vercel so slow Atlas handshakes fail cleanly inside
 * the 10 s function limit and let the caller's fallback run.
 */
export const VERCEL_CONNECT_BUDGET_MS = 6500

/**
 * More forgiving connect budget for local dev and `next build`, where cold
 * cross-region handshakes to Atlas often exceed 2 s.
 */
export const LOCAL_CONNECT_BUDGET_MS = 15000

/** Pauses before the 2nd and 3rd connect attempt inside one call. */
export const CONNECT_RETRY_DELAYS_MS = [250, 750]

const MIN_RETRY_BUDGET_MS = 500
const MAX_CONNECT_TIMEOUT_MS = 10000
const SOCKET_TIMEOUT_MS = 10000
const MAX_POOL_SIZE = 10
const MAX_IDLE_TIME_MS = 60000

/**
 * Resolves the total connect budget (ms) for one `getMongoClient()` call.
 * Honors a valid `MONGODB_CONNECT_TIMEOUT_MS` (>= 500 ms), otherwise picks a
 * tight Vercel budget or a longer local-dev budget.
 */
export function getConnectBudgetMs(
    env: Record<string, string | undefined> = process.env
): number {
    const raw = env.MONGODB_CONNECT_TIMEOUT_MS
    if (raw !== undefined && raw.trim() !== '') {
        const parsed = Number(raw)
        if (Number.isFinite(parsed) && parsed >= MIN_RETRY_BUDGET_MS) {
            return Math.floor(parsed)
        }
    }

    return env.VERCEL ? VERCEL_CONNECT_BUDGET_MS : LOCAL_CONNECT_BUDGET_MS
}

/**
 * Builds MongoClient options bounded by the remaining connect budget and sized
 * for serverless connection pooling.
 */
export function buildClientOptions(budgetMs: number): MongoClientOptions {
    const timeout = Math.max(MIN_RETRY_BUDGET_MS, Math.floor(budgetMs))
    return {
        serverSelectionTimeoutMS: timeout,
        connectTimeoutMS: Math.min(timeout, MAX_CONNECT_TIMEOUT_MS),
        socketTimeoutMS: SOCKET_TIMEOUT_MS,
        maxPoolSize: MAX_POOL_SIZE,
        maxIdleTimeMS: MAX_IDLE_TIME_MS,
    }
}

const isTransient = (error: unknown) =>
    error instanceof MongoServerSelectionError ||
    error instanceof MongoNetworkError ||
    error instanceof MongoNetworkTimeoutError

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function connectWithRetry(uri: string): Promise<MongoClient> {
    const deadline = Date.now() + getConnectBudgetMs()

    for (let attempt = 0; ; attempt++) {
        const remaining = deadline - Date.now()
        const client = new MongoClient(uri, buildClientOptions(remaining))
        try {
            return await client.connect()
        } catch (error) {
            await client.close().catch(() => {})
            const delay = CONNECT_RETRY_DELAYS_MS[attempt]
            if (
                delay === undefined ||
                !isTransient(error) ||
                deadline - Date.now() - delay < MIN_RETRY_BUDGET_MS
            ) {
                throw error
            }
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
