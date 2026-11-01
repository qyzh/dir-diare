'use client'

import { noteqsApi } from '@/lib/admin-api'
import AdminShell from '../../_components/AdminShell'
import NoteForm, {
    EMPTY_NOTE,
    type NoteFormValues,
} from '../../_components/NoteForm'
import { fromDateTimeLocal } from '../../_components/dateTimeLocal'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateNoteQPage() {
    const { toast } = useToast()

    const save = async (v: NoteFormValues) => {
        try {
            await noteqsApi.create({
                date: fromDateTimeLocal(v.date) ?? new Date().toISOString(),
                note: v.note,
                author: v.author,
                source: v.source,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t create note'
            )
            throw err
        }
        toast('success', 'Note created')
    }

    return (
        <AdminShell title="New note" variant="editor">
            <NoteForm
                isNew
                initial={EMPTY_NOTE}
                onSave={save}
                redirectAfterSave="/x/noteqs"
            />
        </AdminShell>
    )
}
