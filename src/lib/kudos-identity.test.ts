import { describe, it, expect, beforeEach } from 'vitest'
import {
    signClientId,
    verifyKudosCookie,
    createClientId,
    isValidSlug,
    getClientIp,
} from './kudos-identity'

describe('kudos-identity', () => {
    beforeEach(() => {
        process.env.KUDOS_SECRET = 'test-secret'
    })

    describe('sign/verify roundtrip', () => {
        it('verifies a cookie signed with the same secret', () => {
            const clientId = createClientId()
            const signed = signClientId(clientId)
            expect(verifyKudosCookie(signed)).toBe(clientId)
        })

        it('rejects a tampered clientId', () => {
            const clientId = createClientId()
            const signed = signClientId(clientId)
            const signature = signed.slice(signed.lastIndexOf('.') + 1)
            const forged = `${createClientId()}.${signature}`
            expect(verifyKudosCookie(forged)).toBeNull()
        })

        it('rejects a valid-format id signed with a different secret', () => {
            const signed = signClientId(createClientId())
            process.env.KUDOS_SECRET = 'another-secret'
            expect(verifyKudosCookie(signed)).toBeNull()
        })

        it('rejects garbage, empty, and missing values', () => {
            expect(verifyKudosCookie(undefined)).toBeNull()
            expect(verifyKudosCookie('')).toBeNull()
            expect(verifyKudosCookie('not-a-cookie')).toBeNull()
            expect(verifyKudosCookie('a.'.repeat(100))).toBeNull()
        })

        it('rejects non-uuid clientIds even when correctly signed', () => {
            const signed = signClientId('../etc/passwd')
            expect(verifyKudosCookie(signed)).toBeNull()
        })

        it('normalizes uppercase uuids to lowercase', () => {
            const clientId = createClientId().toUpperCase()
            const signed = signClientId(clientId)
            expect(verifyKudosCookie(signed)).toBe(clientId.toLowerCase())
        })

        it('returns null when the secret is not configured', () => {
            delete process.env.KUDOS_SECRET
            const signed = signClientId(createClientId())
            expect(verifyKudosCookie(signed)).toBeNull()
        })
    })

    describe('isValidSlug', () => {
        it('accepts real-world slugs including punctuation and unicode', () => {
            expect(isValidSlug('hello-world')).toBe(true)
            expect(isValidSlug("what's-new-in-v2.0?")).toBe(true)
            expect(isValidSlug('résumé-tips-2026')).toBe(true)
            expect(isValidSlug('a')).toBe(true)
        })

        it('rejects empty, oversized, control-char, and non-string slugs', () => {
            expect(isValidSlug('')).toBe(false)
            expect(isValidSlug('x'.repeat(201))).toBe(false)
            expect(isValidSlug('bad\u0000slug')).toBe(false)
            expect(isValidSlug('bad\nslug')).toBe(false)
            expect(isValidSlug(123)).toBe(false)
            expect(isValidSlug(null)).toBe(false)
            expect(isValidSlug(undefined)).toBe(false)
        })
    })

    describe('getClientIp', () => {
        it('prefers the first x-forwarded-for entry', () => {
            const req = new Request('https://example.com', {
                headers: {
                    'x-forwarded-for': '203.0.113.7, 70.41.3.18',
                    'x-real-ip': '198.51.100.1',
                },
            })
            expect(getClientIp(req)).toBe('203.0.113.7')
        })

        it('falls back to x-real-ip then unknown', () => {
            const realIpOnly = new Request('https://example.com', {
                headers: { 'x-real-ip': '198.51.100.1' },
            })
            expect(getClientIp(realIpOnly)).toBe('198.51.100.1')

            const none = new Request('https://example.com')
            expect(getClientIp(none)).toBe('unknown')
        })
    })
})
