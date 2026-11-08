'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '../ui/Toaster'
import {
    kindTitle,
    openEdit,
    saveEdit,
    type AdminKind,
    type EditSession,
} from './contentEditor'

export type EditorState<Doc, Values> =
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; doc: Doc; initial: Values }

/**
 * Loads one item into an editor and saves or deletes it. `save` throws on
 * failure so the form shows the error inline; success toasts, and a changed
 * slug moves the editor to its new address. `remove` toasts either way and
 * returns to the list.
 */
export function useContentEditor<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>,
    key: string
) {
    const router = useRouter()
    const { toast } = useToast()
    const [state, setState] = useState<EditorState<Doc, Values>>({
        status: 'loading',
    })
    const session = useRef<EditSession<Values> | null>(null)

    useEffect(() => {
        // Already editing this item: the address just followed a slug change.
        if (session.current?.key === key) return
        let live = true
        openEdit(kind, key)
            .then((opened) => {
                if (!live) return
                session.current = opened.session
                setState({
                    status: 'ready',
                    doc: opened.doc,
                    initial: opened.session.baseline,
                })
            })
            .catch((err: Error) => {
                if (live) setState({ status: 'error', message: err.message })
            })
        return () => {
            live = false
        }
    }, [kind, key])

    const save = useCallback(
        async (values: Values) => {
            const current = session.current
            if (!current) return
            const next = await saveEdit(kind, current, values)
            session.current = next
            toast('success', kind.savedMessage(values))
            if (next.key !== current.key)
                router.replace(kind.editPath(next.key))
        },
        [kind, router, toast]
    )

    const remove = useCallback(async () => {
        const current = session.current
        if (!current) return
        try {
            await kind.api.remove(current.key)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error
                    ? err.message
                    : `Couldn’t delete ${kind.noun}`
            )
            throw err
        }
        toast('success', `${kindTitle(kind)} deleted`)
        router.push(kind.paths.list)
    }, [kind, router, toast])

    return { state, save, remove }
}
