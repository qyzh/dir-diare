'use client'

import AdminShell from '../../_components/shell/AdminShell'
import ProjectForm from '../../_components/forms/ProjectForm'
import { artPostAdmin } from '../../_components/content/kinds/artPosts'
import { useContentCreator } from '../../_components/content/useContentCreator'

export default function CreateArtPostPage() {
    const creator = useContentCreator(artPostAdmin)

    return (
        <AdminShell title="New project" variant="editor">
            <ProjectForm
                isNew
                initial={creator.initial}
                onSave={creator.save}
            />
        </AdminShell>
    )
}
