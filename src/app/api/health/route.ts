import { NextResponse } from 'next/server'
import { getDb } from '@/lib/server/storage/db-helpers'

export const dynamic = 'force-dynamic'

export async function GET() {
    const checks: Record<string, 'ok' | 'fail'> = {}
    let ok = true

    // Deep check: MongoDB ping with 2s budget
    try {
        const db = await getDb()
        await db.command({ ping: 1 }, { maxTimeMS: 2000 } as unknown as never)
        checks.mongo = 'ok'
    } catch (err) {
        console.error('[health] mongo ping failed:', err)
        checks.mongo = 'fail'
        ok = false
    }

    // Deep check: Unsplash reachability (2s) — non-critical but reported
    const unsplashKey = process.env.UNSPLASH_ACCESS_KEY
    if (unsplashKey) {
        const controller = new AbortController()
        const t = setTimeout(() => controller.abort(), 2000)
        try {
            const res = await fetch('https://api.unsplash.com/', {
                method: 'HEAD',
                headers: { Authorization: `Client-ID ${unsplashKey}` },
                signal: controller.signal,
            })
            checks.unsplash = res.ok || res.status === 401 ? 'ok' : 'fail'
            if (checks.unsplash === 'fail') ok = false
        } catch {
            checks.unsplash = 'fail'
            ok = false
        } finally {
            clearTimeout(t)
        }
    } else {
        checks.unsplash = 'ok'
    }

    return NextResponse.json(
        { status: ok ? 'ok' : 'degraded', checks },
        { status: ok ? 200 : 503 }
    )
}
