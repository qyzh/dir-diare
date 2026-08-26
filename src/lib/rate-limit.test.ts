import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { checkRateLimit, resetRateLimiter, trackedKeyCount } from './rate-limit'

describe('rate-limit', () => {
    beforeEach(() => {
        resetRateLimiter()
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('allows requests up to the limit then blocks', () => {
        for (let i = 0; i < 3; i++) {
            expect(checkRateLimit('k1', 3, 60_000).allowed).toBe(true)
        }
        const blocked = checkRateLimit('k1', 3, 60_000)
        expect(blocked.allowed).toBe(false)
        expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1)
    })

    it('reports retryAfterSec based on oldest hit in window', () => {
        checkRateLimit('k1', 2, 60_000)
        vi.setSystemTime(new Date('2026-01-01T00:00:30Z'))
        checkRateLimit('k1', 2, 60_000)

        const blocked = checkRateLimit('k1', 2, 60_000)
        expect(blocked.allowed).toBe(false)
        expect(blocked.retryAfterSec).toBe(30)
    })

    it('restores allowance once the window elapses', () => {
        for (let i = 0; i < 2; i++) {
            checkRateLimit('k1', 2, 60_000)
        }
        expect(checkRateLimit('k1', 2, 60_000).allowed).toBe(false)

        vi.setSystemTime(new Date('2026-01-01T00:01:01Z'))
        expect(checkRateLimit('k1', 2, 60_000).allowed).toBe(true)
    })

    it('tracks keys independently', () => {
        checkRateLimit('a', 1, 60_000)
        expect(checkRateLimit('a', 1, 60_000).allowed).toBe(false)
        expect(checkRateLimit('b', 1, 60_000).allowed).toBe(true)
    })

    it('caps tracked keys by evicting the least recently used', () => {
        for (let i = 0; i < 10_001; i++) {
            checkRateLimit(`key-${i}`, 1, 60_000)
        }
        expect(trackedKeyCount()).toBe(10_000)
    })
})
