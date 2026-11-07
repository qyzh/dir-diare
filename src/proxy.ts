import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { artPostPageExists } from '@/lib/server/content/art-posts'
import { postPageExists } from '@/lib/server/content/posts'
import { tagPageExists } from '@/lib/server/content/tags'

interface DetailRoute {
    name: string
    /** Matches the whole path; group 1 is the encoded key. */
    pattern: RegExp
    exists: (key: string) => Promise<boolean>
}

/**
 * The detail pages that can 404 on a key, each with the check its content
 * module owns. `/w/tags/<tag>` is tested before `/w/<slug>`; a bare `/w/tags`
 * falls to the Post check, which finds no such Post and answers 404.
 */
const ROUTES: DetailRoute[] = [
    { name: 'tag', pattern: /^\/w\/tags\/([^/]+)\/?$/, exists: tagPageExists },
    { name: 'post', pattern: /^\/w\/([^/]+)\/?$/, exists: postPageExists },
    {
        name: 'project',
        pattern: /^\/l\/([^/]+)\/?$/,
        exists: artPostPageExists,
    },
]

/**
 * Pages known to exist, kept for a few minutes so a page that is read often
 * does not cost a database query on every request. Only "exists" answers are
 * kept: a new Post, Project or Tag is never turned away by a stale "missing",
 * and a page deleted within the window still 404s from the page itself.
 * (`unstable_cache` does not cache inside the proxy, so this lives here.)
 */
const KNOWN_TTL_MS = 5 * 60 * 1000
const KNOWN_MAX = 500
const known = new Map<string, number>()

function isKnown(id: string, now: number): boolean {
    const expires = known.get(id)
    if (expires === undefined) return false
    if (expires > now) return true
    known.delete(id)
    return false
}

function remember(id: string, now: number) {
    if (known.size >= KNOWN_MAX) {
        const oldest = known.keys().next().value
        if (oldest !== undefined) known.delete(oldest)
    }
    known.set(id, now + KNOWN_TTL_MS)
}

/** Forgets every remembered page. For tests. */
export function forgetKnownPages() {
    known.clear()
}

function notFound(request: NextRequest) {
    return NextResponse.rewrite(new URL('/_not-found', request.url), {
        status: 404,
    })
}

/**
 * Next 16 serves an empty `__next_error__` document when `notFound()` is
 * thrown during SSR; the custom boundary only appears after hydration.
 * Rewriting a key that matches nothing to the internal 404 route gives
 * crawlers and no-JS visitors a complete, server-rendered 404 page.
 *
 * If a check fails (for example the database is unreachable), the request
 * goes on to the page, which can still be served from its cache or 404 on
 * its own, rather than every detail page turning into a 500.
 *
 * Remove this once vercel/next.js#99287 is fixed.
 */
export async function proxy(request: NextRequest) {
    const path = request.nextUrl.pathname
    for (const route of ROUTES) {
        const match = route.pattern.exec(path)
        if (!match) continue

        let key: string
        try {
            key = decodeURIComponent(match[1])
        } catch {
            return notFound(request)
        }

        const id = `${route.name}:${key}`
        const now = Date.now()
        if (isKnown(id, now)) return NextResponse.next()

        try {
            if (await route.exists(key)) {
                remember(id, now)
                return NextResponse.next()
            }
        } catch (error) {
            console.error('[proxy] page check failed, passing through', error)
            return NextResponse.next()
        }
        return notFound(request)
    }
    return NextResponse.next()
}

export const config = {
    matcher: ['/w/:path+', '/l/:path+'],
}
