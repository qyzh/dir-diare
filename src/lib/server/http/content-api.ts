import 'server-only'

import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
    readContentBody,
} from './api-helpers'
import type { ContentKind, Viewer } from './content-kind'

interface ItemContext {
    params: Promise<Record<string, string>>
}

async function readViewer(): Promise<Viewer> {
    return { isAdmin: (await checkAuth()).authorized }
}

function invalidate<T>(
    kind: ContentKind<T>,
    ref: { key?: string; item?: T | null }
) {
    for (const tag of [kind.cacheTag, ...(kind.relatedCacheTags ?? [])])
        revalidateTag(tag, { expire: 0 })
    const paths = [
        kind.listPath,
        '/sitemap.xml',
        '/rss.xml',
        ...(kind.detailPaths?.(ref) ?? []),
    ]
    for (const path of new Set(paths)) revalidatePath(path)
}

function notFound(noun: string) {
    return createNotFoundResponse(
        `${noun.charAt(0).toUpperCase()}${noun.slice(1)} not found`
    )
}

async function authorizedWrite(
    failure: string,
    run: () => Promise<Response>
): Promise<Response> {
    const auth = await checkAuth()
    if (!auth.authorized) return auth.response
    try {
        return await run()
    } catch (error) {
        return createErrorResponse(failure, error as Error, 500)
    }
}

/** GET (list) and POST (create) handlers for `/api/<kind>`. */
export function collectionRoute<T>(kind: ContentKind<T>) {
    return {
        async GET() {
            try {
                return NextResponse.json(await kind.list(await readViewer()))
            } catch (error) {
                return createErrorResponse(
                    `Failed to fetch ${kind.plural}`,
                    error as Error,
                    500
                )
            }
        },
        POST(request: Request) {
            return authorizedWrite(
                `Failed to create ${kind.noun}`,
                async () => {
                    const item = await kind.create(
                        await readContentBody(request)
                    )
                    invalidate(kind, { item })
                    return NextResponse.json(item, { status: 201 })
                }
            )
        },
    }
}

/** GET, PUT and DELETE handlers for `/api/<kind>/[slug|id]`. */
export function itemRoute<T>(kind: ContentKind<T>) {
    const keyOf = async ({ params }: ItemContext) => (await params)[kind.param]
    return {
        async GET(_request: Request, context: ItemContext) {
            try {
                const item = await kind.get?.(
                    await keyOf(context),
                    await readViewer()
                )
                return item ? NextResponse.json(item) : notFound(kind.noun)
            } catch (error) {
                return createErrorResponse(
                    `Failed to fetch ${kind.noun}`,
                    error as Error,
                    500
                )
            }
        },
        PUT(request: Request, context: ItemContext) {
            return authorizedWrite(
                `Failed to update ${kind.noun}`,
                async () => {
                    const key = await keyOf(context)
                    const item = await kind.update(
                        key,
                        await readContentBody(request)
                    )
                    if (!item) return notFound(kind.noun)
                    invalidate(kind, { key, item })
                    return NextResponse.json(item)
                }
            )
        },
        DELETE(_request: Request, context: ItemContext) {
            return authorizedWrite(
                `Failed to delete ${kind.noun}`,
                async () => {
                    const key = await keyOf(context)
                    if (!(await kind.remove(key))) return notFound(kind.noun)
                    invalidate(kind, { key })
                    return new NextResponse(null, { status: 204 })
                }
            )
        },
    }
}
