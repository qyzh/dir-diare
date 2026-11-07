'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '../ui/Toaster'
import { createItem, type AdminKind } from './contentEditor'

/**
 * Creates an item from a blank form. `save` throws on failure so the form
 * shows the error inline; on success it toasts and returns to the list.
 */
export function useContentCreator<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>
) {
    const router = useRouter()
    const { toast } = useToast()

    const save = useCallback(
        async (values: Values) => {
            await createItem(kind, values)
            toast('success', kind.createdMessage(values))
            router.push(kind.paths.list)
        },
        [kind, router, toast]
    )

    return { initial: kind.empty, save }
}
