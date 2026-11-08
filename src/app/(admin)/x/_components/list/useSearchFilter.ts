'use client'

import { useMemo, useState } from 'react'

/**
 * Shared search-filter state for admin list pages. Keeps query in one place
 * and derives the filtered array via a caller-supplied predicate.
 *
 * Extracted to eliminate duplicate `useState` + `useMemo` filter logic that
 * appeared in 5 list pages (Duplicate Code smell).
 */
export function useSearchFilter<T>(
    items: T[],
    predicate: (item: T, query: string) => boolean
) {
    const [query, setQuery] = useState('')

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return items
        return items.filter((item) => predicate(item, q))
    }, [items, query, predicate])

    return { query, setQuery, filtered }
}
