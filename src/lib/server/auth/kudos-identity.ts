import 'server-only'

import { createHmac, randomUUID, timingSafeEqual } from 'crypto'

export const KUDOS_COOKIE_NAME = 'kudos_id'

const KUDOS_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const MAX_COOKIE_VALUE_LENGTH = 128
const MAX_SLUG_LENGTH = 200

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/

function getSecret(): string {
    return process.env.KUDOS_SECRET ?? ''
}

function computeSignature(clientId: string): string {
    return createHmac('sha256', getSecret()).update(clientId).digest('hex')
}

export function signClientId(clientId: string): string {
    return `${clientId}.${computeSignature(clientId)}`
}

export function verifyKudosCookie(value: string | undefined): string | null {
    if (!value || !getSecret()) return null
    if (value.length > MAX_COOKIE_VALUE_LENGTH) return null

    const dotIndex = value.lastIndexOf('.')
    if (dotIndex === -1) return null

    const clientId = value.slice(0, dotIndex)
    const signature = value.slice(dotIndex + 1)

    const expected = Buffer.from(computeSignature(clientId), 'utf8')
    const received = Buffer.from(signature, 'utf8')
    if (
        received.length !== expected.length ||
        !timingSafeEqual(received, expected)
    ) {
        return null
    }
    if (!UUID_RE.test(clientId)) return null
    return clientId.toLowerCase()
}

export function createClientId(): string {
    return randomUUID()
}

export interface KudosCookieOptions {
    httpOnly: true
    secure: boolean
    sameSite: 'lax'
    maxAge: number
    path: '/'
}

export function buildKudosCookie(clientId: string): {
    name: string
    value: string
    options: KudosCookieOptions
} {
    return {
        name: KUDOS_COOKIE_NAME,
        value: signClientId(clientId),
        options: {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: KUDOS_COOKIE_MAX_AGE,
            path: '/',
        },
    }
}

export function isValidSlug(slug: unknown): slug is string {
    if (typeof slug !== 'string') return false
    if (slug.length === 0 || slug.length > MAX_SLUG_LENGTH) return false
    if (CONTROL_CHARS_RE.test(slug)) return false
    return true
}

export function getClientIp(req: Request): string {
    const forwarded = req.headers.get('x-forwarded-for')
    if (forwarded) {
        const first = forwarded.split(',')[0].trim()
        if (first) return first
    }
    return req.headers.get('x-real-ip') ?? 'unknown'
}
