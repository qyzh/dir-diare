'use client'

import { use } from 'react'
import AdminShell from '../../../_components/shell/AdminShell'
import ProjectForm from '../../../_components/forms/ProjectForm'
import { artPostAdmin } from '../../../_components/content/kinds/artPosts'
import { useContentEditor } from '../../../_components/content/useContentEditor'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditArtPostPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = use(params)
    const editor = useContentEditor(artPostAdmin, slug)

    return (
        <AdminShell title="Edit project" variant="editor">
            {editor.state.status === 'ready' ? (
                <ProjectForm
                    initial={editor.state.initial}
                    onSave={editor.save}
                    onDelete={editor.remove}
                />
            ) : (
                <EditorLoading
                    backHref={artPostAdmin.paths.list}
                    backLabel={artPostAdmin.label}
                    noun={artPostAdmin.noun}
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
