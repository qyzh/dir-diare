'use client'

import AdminShell from '../../_components/shell/AdminShell'
import NoteForm from '../../_components/forms/NoteForm'
import { noteAdmin } from '../../_components/content/kinds/notes'
import { useContentCreator } from '../../_components/content/useContentCreator'

export default function CreateNotePage() {
    const creator = useContentCreator(noteAdmin)

    return (
        <AdminShell title="New note" variant="editor">
            <NoteForm isNew initial={creator.initial} onSave={creator.save} />
        </AdminShell>
    )
}
