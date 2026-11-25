import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mongo = vi.hoisted(() => {
    class MongoServerSelectionError extends Error {}
    class MongoNetworkError extends Error {}
    class MongoNetworkTimeoutError extends Error {}
    return {
        MongoServerSelectionError,
        MongoNetworkError,
        MongoNetworkTimeoutError,
        constructed: 0,
        options: [] as Record<string, unknown>[],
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
        constructor(_uri: string, options: Record<string, unknown>) {
            mongo.options.push(options)
        }
    },
}))

async function load() {
    vi.resetModules()
    return import('./mongodb')
}

const originalVercel = process.env.VERCEL
const originalTimeout = process.env.MONGODB_CONNECT_TIMEOUT_MS
const originalUri = process.env.MONGODB_URI

beforeEach(() => {
    mongo.constructed = 0
    mongo.options = []
    mongo.connect.mockReset()
    globalThis._mongoClientPromise = undefined
    process.env.MONGODB_URI = 'mongodb://test'
    delete process.env.VERCEL
    delete process.env.MONGODB_CONNECT_TIMEOUT_MS
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
    if (originalVercel === undefined) delete process.env.VERCEL
    else process.env.VERCEL = originalVercel
    if (originalTimeout === undefined)
        delete process.env.MONGODB_CONNECT_TIMEOUT_MS
    else process.env.MONGODB_CONNECT_TIMEOUT_MS = originalTimeout
    if (originalUri === undefined) delete process.env.MONGODB_URI
    else process.env.MONGODB_URI = originalUri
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

    it('picks environment-aware connect budgets and honors valid overrides', async () => {
        const {
            VERCEL_CONNECT_BUDGET_MS,
            LOCAL_CONNECT_BUDGET_MS,
            getConnectBudgetMs,
            buildClientOptions,
        } = await load()

        expect(VERCEL_CONNECT_BUDGET_MS).toBeLessThanOrEqual(7000)
        expect(getConnectBudgetMs({ VERCEL: '1' })).toBe(
            VERCEL_CONNECT_BUDGET_MS
        )
        expect(getConnectBudgetMs({})).toBe(LOCAL_CONNECT_BUDGET_MS)
        expect(
            getConnectBudgetMs({ MONGODB_CONNECT_TIMEOUT_MS: '12000' })
        ).toBe(12000)

        // Invalid or too-small overrides fall back to the environment default.
        expect(getConnectBudgetMs({ MONGODB_CONNECT_TIMEOUT_MS: 'abc' })).toBe(
            LOCAL_CONNECT_BUDGET_MS
        )
        expect(getConnectBudgetMs({ MONGODB_CONNECT_TIMEOUT_MS: '100' })).toBe(
            LOCAL_CONNECT_BUDGET_MS
        )
        expect(
            getConnectBudgetMs({
                VERCEL: '1',
                MONGODB_CONNECT_TIMEOUT_MS: 'Infinity',
            })
        ).toBe(VERCEL_CONNECT_BUDGET_MS)

        expect(buildClientOptions(15000)).toEqual({
            serverSelectionTimeoutMS: 15000,
            connectTimeoutMS: 10000,
            socketTimeoutMS: 10000,
            maxPoolSize: 10,
            maxIdleTimeMS: 60000,
        })
    })

    it('stops retrying when a slow transient failure consumes the connect budget', async () => {
        process.env.VERCEL = '1'
        const { getMongoClient } = await load()
        mongo.connect.mockImplementation(
            () =>
                new Promise((_, reject) =>
                    setTimeout(
                        () =>
                            reject(
                                new mongo.MongoNetworkTimeoutError('slow tls')
                            ),
                        6200
                    )
                )
        )

        const pending = getMongoClient()
        const expectation = expect(pending).rejects.toThrow('slow tls')
        await vi.advanceTimersByTimeAsync(6200)
        await expectation
        expect(mongo.connect).toHaveBeenCalledTimes(1)
    })

    it('passes remaining budget and bounded pool options on retries', async () => {
        process.env.VERCEL = '1'
        const { getMongoClient, VERCEL_CONNECT_BUDGET_MS } = await load()
        mongo.connect
            .mockImplementationOnce(
                () =>
                    new Promise((_, reject) =>
                        setTimeout(
                            () => reject(new mongo.MongoNetworkError('blip')),
                            1500
                        )
                    )
            )
            .mockImplementationOnce(async (c) => c)

        const pending = getMongoClient()
        await vi.advanceTimersByTimeAsync(1500 + 250)
        await expect(pending).resolves.toBeDefined()

        expect(mongo.options).toHaveLength(2)
        expect(mongo.options[0]).toEqual({
            serverSelectionTimeoutMS: VERCEL_CONNECT_BUDGET_MS,
            connectTimeoutMS: VERCEL_CONNECT_BUDGET_MS,
            socketTimeoutMS: 10000,
            maxPoolSize: 10,
            maxIdleTimeMS: 60000,
        })
        expect(mongo.options[1]).toEqual({
            serverSelectionTimeoutMS: VERCEL_CONNECT_BUDGET_MS - 1500 - 250,
            connectTimeoutMS: VERCEL_CONNECT_BUDGET_MS - 1500 - 250,
            socketTimeoutMS: 10000,
            maxPoolSize: 10,
            maxIdleTimeMS: 60000,
        })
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
