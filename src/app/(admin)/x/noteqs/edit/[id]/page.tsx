'use client'

import { use } from 'react'
import AdminShell from '../../../_components/shell/AdminShell'
import NoteForm from '../../../_components/forms/NoteForm'
import { noteAdmin } from '../../../_components/content/kinds/notes'
import { useContentEditor } from '../../../_components/content/useContentEditor'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditNotePage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const editor = useContentEditor(noteAdmin, id)

    return (
        <AdminShell title="Edit note" variant="editor">
            {editor.state.status === 'ready' ? (
                <NoteForm
                    initial={editor.state.initial}
                    onSave={editor.save}
                    onDelete={editor.remove}
                />
            ) : (
                <EditorLoading
                    backHref={noteAdmin.paths.list}
                    backLabel={noteAdmin.label}
                    noun={noteAdmin.noun}
                    error={
                        editor.state.status === 'error'
                            ? editor.state.message
                            : null
                    }
                />
            )}
        </AdminShell>
    )
}
