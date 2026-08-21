'use client'

import { useCallback, useState } from 'react'
import { useToast } from './ui/Toaster'

export interface PendingDelete {
    /** Item id — also used as busy key */
    id: string
    /** Display name shown inside the confirm dialog */
    title: string
    /** Lowercase noun for messages, e.g. 'post', 'note', 'song' */
    noun: string
    /** Performs the actual DELETE request (throws on failure) */
    run: () => Promise<void>
}

/**
 * Shared content-row action state: busy tracking, toast feedback, and a
 * confirm-gated delete flow. Replaces window.confirm + silent success.
 *
 * Usage:
 *   const actions = useContentActions(refresh)
 *   await actions.runAction(post._id, task, 'Post published')
 *   actions.requestDelete({ id, title: post.title, noun: 'post', run })
 *   <ConfirmDialog open={!!actions.deleteTarget} ... />
 */
export function useContentActions(refresh: () => void | Promise<void>) {
    const { toast } = useToast()
    const [rowBusy, setRowBusy] = useState<string | null>(null)
    const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
        null
    )
    const [deleting, setDeleting] = useState(false)

    /** Run any row mutation with busy state, success/error toast and refresh. */
    const runAction = useCallback(
        async (
            id: string,
            task: () => Promise<void>,
            successMessage: string
        ) => {
            setRowBusy(id)
            try {
                await task()
                toast('success', successMessage)
                await refresh()
            } catch (err) {
                toast(
                    'danger',
                    err instanceof Error ? err.message : 'Something went wrong'
                )
                throw err
            } finally {
                setRowBusy(null)
            }
        },
        [toast, refresh]
    )

    const requestDelete = useCallback((target: PendingDelete) => {
        setPendingDelete(target)
    }, [])

    const cancelDelete = useCallback(() => {
        if (!deleting) setPendingDelete(null)
    }, [deleting])

    const confirmDelete = useCallback(async () => {
        if (!pendingDelete || deleting) return
        setDeleting(true)
        try {
            await pendingDelete.run()
            toast(
                'success',
                `${pendingDelete.noun.charAt(0).toUpperCase()}${pendingDelete.noun.slice(1)} deleted`
            )
            await refresh()
            setPendingDelete(null)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error
                    ? err.message
                    : `Failed to delete ${pendingDelete.noun}`
            )
        } finally {
            setDeleting(false)
        }
    }, [pendingDelete, deleting, toast, refresh])

    return {
        rowBusy,
        pendingDelete,
        deleting,
        runAction,
        requestDelete,
        confirmDelete,
        cancelDelete,
    }
}
