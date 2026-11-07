'use client'

import { use } from 'react'
import AdminShell from '../../../_components/shell/AdminShell'
import SongForm from '../../../_components/forms/SongForm'
import { songAdmin } from '../../../_components/content/kinds/songs'
import { useContentEditor } from '../../../_components/content/useContentEditor'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditSongPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const editor = useContentEditor(songAdmin, id)

    return (
        <AdminShell title="Edit song" variant="editor">
            {editor.state.status === 'ready' ? (
                <SongForm
                    initial={editor.state.initial}
                    onSave={editor.save}
                    onDelete={editor.remove}
                />
            ) : (
                <EditorLoading
                    backHref={songAdmin.paths.list}
                    backLabel={songAdmin.label}
                    noun={songAdmin.noun}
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
