/** Who is reading. Admin viewers may see drafts; everyone else sees published content only. */
export interface Viewer {
    isAdmin: boolean
}

/**
 * Everything the HTTP layer needs to know about one kind of content.
 * A kind owns its cache tag and the paths that render it, so the
 * route handlers never repeat that policy.
 */
export interface ContentKind<T> {
    /** Singular noun used in messages, e.g. "art post". */
    noun: string
    plural: string
    /** Name of the dynamic route segment: /api/posts/[slug] → "slug". */
    param: 'slug' | 'id'
    cacheTag: string
    /** Other kinds' cache tags this kind's writes also make stale. */
    relatedCacheTags?: string[]
    listPath: string
    /** Extra pages to purge when one item changes. */
    detailPaths?: (ref: { key?: string; item?: T | null }) => string[]
    list: (viewer: Viewer) => Promise<T[]>
    /** Absent when the kind has no single-item read endpoint. */
    get?: (key: string, viewer: Viewer) => Promise<T | null>
    create: (body: unknown) => Promise<T>
    update: (key: string, body: unknown) => Promise<T | null>
    remove: (key: string) => Promise<boolean>
}
