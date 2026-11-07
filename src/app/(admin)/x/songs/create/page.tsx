'use client'

import AdminShell from '../../_components/AdminShell'
import SongForm from '../../_components/SongForm'
import { songAdmin } from '../../_components/content/kinds/songs'
import { useContentCreator } from '../../_components/content/useContentCreator'

export default function CreateSongPage() {
    const creator = useContentCreator(songAdmin)

    return (
        <AdminShell title="New song" variant="editor">
            <SongForm isNew initial={creator.initial} onSave={creator.save} />
        </AdminShell>
    )
}
