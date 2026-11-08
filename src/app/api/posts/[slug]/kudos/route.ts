import { NextRequest, NextResponse } from 'next/server'
import {
    buildKudosCookie,
    createClientId,
    getClientIp,
    isValidSlug,
    KUDOS_COOKIE_NAME,
    verifyKudosCookie,
} from '@/lib/server/auth/kudos-identity'
import { readKudos, toggleKudos } from '@/lib/server/content/kudos'
import { checkRateLimit } from '@/lib/server/http/rate-limit'

const TOGGLE_LIMIT = 20
const TOGGLE_WINDOW_MS = 60_000
const ISSUANCE_LIMIT = 5
const ISSUANCE_WINDOW_MS = 60_000

interface RouteContext {
    params: Promise<{ slug: string }>
}

function invalidSlugResponse() {
    return Response.json({ error: 'invalid slug' }, { status: 400 })
}

function notFoundResponse() {
    return Response.json({ error: 'not found' }, { status: 404 })
}

function tooManyRequestsResponse(retryAfterSec: number) {
    return Response.json(
        { error: 'too many requests' },
        {
            status: 429,
            headers: { 'Retry-After': String(Math.max(1, retryAfterSec)) },
        }
    )
}

export async function GET(req: NextRequest, { params }: RouteContext) {
    const { slug } = await params
    if (!isValidSlug(slug)) return invalidSlugResponse()

    const clientId = verifyKudosCookie(
        req.cookies.get(KUDOS_COOKIE_NAME)?.value
    )
    // Drafts answer 404: their records are kept but they take no kudos.
    const state = await readKudos(slug, clientId)
    return state ? Response.json(state) : notFoundResponse()
}

export async function POST(req: NextRequest, { params }: RouteContext) {
    const { slug } = await params
    if (!isValidSlug(slug)) return invalidSlugResponse()

    const existingId = verifyKudosCookie(
        req.cookies.get(KUDOS_COOKIE_NAME)?.value
    )

    // A known reader is limited per id; a new one per address, so a client
    // cannot mint fresh ids to get around the toggle limit.
    const check = existingId
        ? checkRateLimit(
              `kudos:toggle:${existingId}`,
              TOGGLE_LIMIT,
              TOGGLE_WINDOW_MS
          )
        : checkRateLimit(
              `kudos:issue:${getClientIp(req)}`,
              ISSUANCE_LIMIT,
              ISSUANCE_WINDOW_MS
          )
    if (!check.allowed) return tooManyRequestsResponse(check.retryAfterSec)

    const clientId = existingId ?? createClientId()
    const state = await toggleKudos(slug, clientId)
    if (!state) return notFoundResponse()

    const res = NextResponse.json(state)
    const cookie = buildKudosCookie(clientId)
    res.cookies.set(cookie.name, cookie.value, cookie.options)
    return res
}
