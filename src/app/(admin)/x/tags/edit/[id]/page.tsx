'use client'

import { use } from 'react'
import AdminShell from '../../../_components/shell/AdminShell'
import TagForm from '../../../_components/forms/TagForm'
import { tagAdmin } from '../../../_components/content/kinds/tags'
import { useContentEditor } from '../../../_components/content/useContentEditor'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditTagPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const editor = useContentEditor(tagAdmin, id)

    return (
        <AdminShell title="Edit tag" variant="editor">
            {editor.state.status === 'ready' ? (
                <TagForm
                    slug={editor.state.doc.slug}
                    initial={editor.state.initial}
                    onSave={editor.save}
                />
            ) : (
                <EditorLoading
                    backHref={tagAdmin.paths.list}
                    backLabel={tagAdmin.label}
                    noun={tagAdmin.noun}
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
