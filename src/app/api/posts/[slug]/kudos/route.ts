import { NextRequest, NextResponse } from 'next/server'
import {
    buildKudosCookie,
    createClientId,
    getClientIp,
    isValidSlug,
    KUDOS_COOKIE_NAME,
    verifyKudosCookie,
} from '@/lib/server/auth/kudos-identity'
import {
    adjustKudosCount,
    ensureKudosIndexes,
    getKudosCount,
    giveKudosRecord,
    hasGivenKudos,
    publishedPostExists,
    removeKudosRecord,
} from '@/lib/server/content/kudos'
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

    // SECURITY: block kudos on drafts — disabled but records kept (plan Q6-A)
    if (!(await publishedPostExists(slug))) return notFoundResponse()

    const clientId = verifyKudosCookie(
        req.cookies.get(KUDOS_COOKIE_NAME)?.value
    )
    const count = await getKudosCount(slug)
    const sent = clientId ? await hasGivenKudos(slug, clientId) : false

    return Response.json({ kudos: count, sent })
}

export async function POST(req: NextRequest, { params }: RouteContext) {
    const { slug } = await params
    if (!isValidSlug(slug)) return invalidSlugResponse()

    const existingId = verifyKudosCookie(
        req.cookies.get(KUDOS_COOKIE_NAME)?.value
    )

    if (existingId) {
        const toggleCheck = checkRateLimit(
            `kudos:toggle:${existingId}`,
            TOGGLE_LIMIT,
            TOGGLE_WINDOW_MS
        )
        if (!toggleCheck.allowed)
            return tooManyRequestsResponse(toggleCheck.retryAfterSec)
    } else {
        const issuanceCheck = checkRateLimit(
            `kudos:issue:${getClientIp(req)}`,
            ISSUANCE_LIMIT,
            ISSUANCE_WINDOW_MS
        )
        if (!issuanceCheck.allowed) {
            return tooManyRequestsResponse(issuanceCheck.retryAfterSec)
        }
    }

    // SECURITY: block kudos on drafts — disabled but records kept (plan Q6-A)
    if (!(await publishedPostExists(slug))) return notFoundResponse()

    await ensureKudosIndexes()

    const clientId = existingId ?? createClientId()
    let sent: boolean

    if (await hasGivenKudos(slug, clientId)) {
        const removed = await removeKudosRecord(slug, clientId)
        if (removed) {
            await adjustKudosCount(slug, -1)
        }
        sent = false
    } else {
        const inserted = await giveKudosRecord(slug, clientId)
        if (inserted) {
            await adjustKudosCount(slug, 1)
        }
        sent = true
    }

    const kudos = await getKudosCount(slug)

    const res = NextResponse.json({ kudos, sent })
    const cookie = buildKudosCookie(clientId)
    res.cookies.set(cookie.name, cookie.value, cookie.options)
    return res
}
