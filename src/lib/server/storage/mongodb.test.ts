import { beforeEach, describe, expect, it, vi } from 'vitest'

const mongo = vi.hoisted(() => {
    class MongoServerSelectionError extends Error {}
    class MongoNetworkError extends Error {}
    class MongoNetworkTimeoutError extends Error {}
    return {
        MongoServerSelectionError,
        MongoNetworkError,
        MongoNetworkTimeoutError,
        constructed: 0,
        connect: vi.fn(),
    }
})

vi.mock('mongodb', () => ({
    MongoServerSelectionError: mongo.MongoServerSelectionError,
    MongoNetworkError: mongo.MongoNetworkError,
    MongoNetworkTimeoutError: mongo.MongoNetworkTimeoutError,
    MongoClient: class {
        constructed = ++mongo.constructed
        connect = () => mongo.connect(this)
        close = async () => {}
    },
}))

async function load() {
    vi.resetModules()
    return import('./mongodb')
}

beforeEach(() => {
    mongo.constructed = 0
    mongo.connect.mockReset()
    globalThis._mongoClientPromise = undefined
    process.env.MONGODB_URI = 'mongodb://test'
    vi.useFakeTimers()
})

describe('mongodb client', () => {
    it('does not connect at import', async () => {
        await load()
        expect(mongo.constructed).toBe(0)
        expect(mongo.connect).not.toHaveBeenCalled()
    })

    it('retries a failed connect on the next call and then caches', async () => {
        const { getMongoClient, CONNECT_RETRY_DELAYS_MS } = await load()
        CONNECT_RETRY_DELAYS_MS.splice(0)
        mongo.connect.mockRejectedValueOnce(
            new mongo.MongoServerSelectionError('no primary')
        )
        mongo.connect.mockImplementation(async (c) => c)

        await expect(getMongoClient()).rejects.toThrow('no primary')
        const first = await getMongoClient()
        expect(await getMongoClient()).toBe(first)
        expect(mongo.connect).toHaveBeenCalledTimes(2)
    })

    it('retries transient errors with backoff inside one call', async () => {
        const { getMongoClient } = await load()
        mongo.connect
            .mockRejectedValueOnce(new mongo.MongoNetworkError('a'))
            .mockRejectedValueOnce(new mongo.MongoServerSelectionError('b'))
            .mockImplementation(async (c) => c)

        const pending = getMongoClient()
        await vi.advanceTimersByTimeAsync(1000)
        await expect(pending).resolves.toBeDefined()
        expect(mongo.connect).toHaveBeenCalledTimes(3)
    })

    it('shares one in-flight connect between concurrent callers', async () => {
        const { getMongoClient } = await load()
        mongo.connect.mockImplementation(async (c) => c)
        const [a, b, c] = await Promise.all([
            getMongoClient(),
            getMongoClient(),
            getMongoClient(),
        ])
        expect(a).toBe(b)
        expect(b).toBe(c)
        expect(mongo.connect).toHaveBeenCalledTimes(1)
    })

    it('does not retry a non-transient error', async () => {
        const { getMongoClient } = await load()
        mongo.connect.mockRejectedValue(new Error('bad auth'))
        await expect(getMongoClient()).rejects.toThrow('bad auth')
        expect(mongo.connect).toHaveBeenCalledTimes(1)
    })

    it('gives up on every connect attempt well inside the 10 s function limit', async () => {
        const { CLIENT_OPTIONS, CONNECT_RETRY_DELAYS_MS } = await load()
        const attempts = CONNECT_RETRY_DELAYS_MS.length + 1
        const worstCase =
            attempts * CLIENT_OPTIONS.serverSelectionTimeoutMS +
            CONNECT_RETRY_DELAYS_MS.reduce((sum, ms) => sum + ms, 0)
        expect(worstCase).toBeLessThanOrEqual(7000)
    })

    it('raises the missing-URI error at first use', async () => {
        delete process.env.MONGODB_URI
        const mod = await load()
        await expect(mod.getMongoClient()).rejects.toThrow('Mongo URI')
    })

    it('default export connects lazily when awaited', async () => {
        const mod = await load()
        mongo.connect.mockImplementation(async (c) => c)
        expect(mongo.constructed).toBe(0)
        await mod.default
        expect(mongo.constructed).toBe(1)
    })
})
