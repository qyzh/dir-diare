'use client'

import { noteqsApi } from '@/lib/admin-api'
import { use, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import NoteForm, { type NoteFormValues } from '../../../_components/NoteForm'
import {
    fromDateTimeLocal,
    toDateTimeLocal,
} from '../../../_components/dateTimeLocal'
import { useToast } from '../../../_components/ui/Toaster'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditNoteQPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const [initial, setInitial] = useState<NoteFormValues | null>(null)
    const [error, setError] = useState<string | null>(null)
    // The saved timestamp is kept as-is unless the date field changes.
    const loaded = useRef({ iso: '', local: '' })

    useEffect(() => {
        let live = true
        noteqsApi
            .get(id)
            .then((d) => {
                if (!live) return
                const local = toDateTimeLocal(d.date)
                loaded.current = { iso: d.date, local }
                setInitial({
                    note: d.note,
                    author: d.author || '',
                    source: d.source || '',
                    date: local,
                })
            })
            .catch((err: Error) => live && setError(err.message))
        return () => {
            live = false
        }
    }, [id])

    const save = async (v: NoteFormValues) => {
        try {
            await noteqsApi.update(id, {
                date:
                    v.date === loaded.current.local
                        ? loaded.current.iso
                        : (fromDateTimeLocal(v.date) ?? loaded.current.iso),
                note: v.note,
                author: v.author,
                source: v.source,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t save note'
            )
            throw err
        }
        toast('success', 'Note saved')
    }

    const remove = async () => {
        try {
            await noteqsApi.remove(id)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t delete note'
            )
            throw err
        }
        toast('success', 'Note deleted')
        router.push('/x/noteqs')
    }

    if (error || !initial) {
        return (
            <AdminShell title="Edit note" variant="editor">
                <EditorLoading
                    backHref="/x/noteqs"
                    backLabel="Notes"
                    noun="note"
                    error={error}
                />
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit note" variant="editor">
            <NoteForm initial={initial} onSave={save} onDelete={remove} />
        </AdminShell>
    )
}
