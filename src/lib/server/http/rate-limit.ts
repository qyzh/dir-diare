import 'server-only'

interface RateLimitResult {
    allowed: boolean
    retryAfterSec: number
}

const buckets = new Map<string, number[]>()

const MAX_TRACKED_KEYS = 10_000

export function checkRateLimit(
    key: string,
    limit: number,
    windowMs: number
): RateLimitResult {
    const now = Date.now()
    let timestamps = buckets.get(key)

    if (!timestamps) {
        if (buckets.size >= MAX_TRACKED_KEYS) {
            evictOldestKey()
        }
        timestamps = []
        buckets.set(key, timestamps)
    }

    timestamps = timestamps.filter((t) => now - t < windowMs)
    buckets.set(key, timestamps)

    if (timestamps.length >= limit) {
        const oldest = timestamps[0]
        return {
            allowed: false,
            retryAfterSec: Math.max(
                1,
                Math.ceil((windowMs - (now - oldest)) / 1000)
            ),
        }
    }

    timestamps.push(now)
    return { allowed: true, retryAfterSec: 0 }
}

function evictOldestKey(): void {
    let oldestKey: string | null = null
    let oldestTime = Infinity
    for (const [key, times] of buckets) {
        const last = times[times.length - 1] ?? 0
        if (last < oldestTime) {
            oldestTime = last
            oldestKey = key
        }
    }
    if (oldestKey !== null) {
        buckets.delete(oldestKey)
    }
}

export function resetRateLimiter(): void {
    buckets.clear()
}

export function trackedKeyCount(): number {
    return buckets.size
}
