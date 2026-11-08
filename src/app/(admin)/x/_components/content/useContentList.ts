'use client'

import { useCallback, useEffect, useState } from 'react'
import type { ContentApi } from '@/lib/client/admin-api'

/** Every item of one Content kind, with loading, error and a refresh. */
export function useContentList<Doc>(kind: { api: ContentApi<Doc> }) {
    const [data, setData] = useState<Doc[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const refresh = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            setData(await kind.api.list())
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'An unknown error occurred'
            )
        } finally {
            setIsLoading(false)
        }
    }, [kind])

    useEffect(() => {
        void refresh()
    }, [refresh])

    return { data, isLoading, error, refresh }
}
