import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { listArtPostPageSlugs } from '@/lib/server/content/art-posts'
import { listPostPageSlugs } from '@/lib/server/content/posts'
import { listTagPageSlugs } from '@/lib/server/content/tags'

interface DetailRoute {
    name: string
    /** Matches the whole path; group 1 is the encoded key. */
    pattern: RegExp
    /** Every key that has a page, from the content module that owns it. */
    keys: () => Promise<string[]>
}

/**
 * The detail pages that can 404 on a key, each with the list its content
 * module owns. `/w/tags/<tag>` is tested before `/w/<slug>`; a bare `/w/tags`
 * serves the Tags index page and passes straight through.
 */
const ROUTES: DetailRoute[] = [
    { name: 'tag', pattern: /^\/w\/tags\/([^/]+)\/?$/, keys: listTagPageSlugs },
    { name: 'post', pattern: /^\/w\/([^/]+)\/?$/, keys: listPostPageSlugs },
    {
        name: 'project',
        pattern: /^\/l\/([^/]+)\/?$/,
        keys: listArtPostPageSlugs,
    },
]

/**
 * Each kind's keys are read in one query and kept for a few minutes, so
 * opening pages (and the prefetches of a list's links) costs no database
 * query per request. (`unstable_cache` does not cache inside the proxy, so
 * this lives here.)
 *
 * - A key in the list passes. A page deleted within the window still 404s
 *   from the page itself.
 * - A key missing from the list reloads the list first, so a Post published
 *   a moment ago is not turned away. Reloads happen at most once per
 *   `RELOAD_GAP_MS` per kind; any other unknown key in that gap is a 404
 *   with no query, so a burst of made-up addresses cannot flood the database.
 */
export const LIST_TTL_MS = 5 * 60 * 1000
export const RELOAD_GAP_MS = 2000
/**
 * How long a request waits for the list before it goes on to the page,
 * which can be served from its cache or 404 on its own. The load keeps
 * running and fills the list for the next request.
 */
export const CHECK_TIMEOUT_MS = 1500

interface KeyList {
    keys: Set<string>
    loadedAt: number
}

const lists = new Map<string, KeyList>()
const loading = new Map<string, Promise<Set<string>>>()

/** Forgets every kept list. For tests. */
export function forgetKnownPages() {
    lists.clear()
    loading.clear()
}

/** One load per kind at a time; concurrent callers share it. */
function loadKeys(route: DetailRoute): Promise<Set<string>> {
    const pending = loading.get(route.name)
    if (pending) return pending
    const load = route
        .keys()
        .then((keys) => {
            const set = new Set(keys)
            lists.set(route.name, { keys: set, loadedAt: Date.now() })
            return set
        })
        .finally(() => loading.delete(route.name))
    loading.set(route.name, load)
    return load
}

async function pageExists(route: DetailRoute, key: string): Promise<boolean> {
    const list = lists.get(route.name)
    const age = list ? Date.now() - list.loadedAt : Infinity
    if (list && age < LIST_TTL_MS) {
        if (list.keys.has(key)) return true
        if (age < RELOAD_GAP_MS) return false
    }
    return (await loadKeys(route)).has(key)
}

const TIMED_OUT = Symbol('timed out')

async function withinTimeout<T>(
    work: Promise<T>
): Promise<T | typeof TIMED_OUT> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
        timer = setTimeout(() => resolve(TIMED_OUT), CHECK_TIMEOUT_MS)
    })
    try {
        return await Promise.race([work, timeout])
    } finally {
        clearTimeout(timer)
    }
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
 * If the list cannot be read in time (for example the database is slow or
 * unreachable), the request goes on to the page, which can still be served
 * from its cache or 404 on its own, rather than every detail page waiting
 * on the database or turning into a 500.
 *
 * Remove this once vercel/next.js#99287 is fixed.
 */
export async function proxy(request: NextRequest) {
    const path = request.nextUrl.pathname
    if (path === '/w/tags' || path === '/w/tags/') {
        return NextResponse.next()
    }
    for (const route of ROUTES) {
        const match = route.pattern.exec(path)
        if (!match) continue

        let key: string
        try {
            key = decodeURIComponent(match[1])
        } catch {
            return notFound(request)
        }

        try {
            const exists = await withinTimeout(pageExists(route, key))
            if (exists === TIMED_OUT) {
                console.warn(
                    `[proxy] ${route.name} list took over ${CHECK_TIMEOUT_MS} ms, passing through`
                )
                return NextResponse.next()
            }
            return exists ? NextResponse.next() : notFound(request)
        } catch (error) {
            console.error('[proxy] page check failed, passing through', error)
            return NextResponse.next()
        }
    }
    return NextResponse.next()
}

export const config = {
    matcher: ['/w/:path+', '/l/:path+'],
}
