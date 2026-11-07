'use client'

import { use } from 'react'
import AdminShell from '../../../_components/shell/AdminShell'
import PostForm from '../../../_components/forms/PostForm'
import { postAdmin } from '../../../_components/content/kinds/posts'
import { useContentEditor } from '../../../_components/content/useContentEditor'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditPostPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = use(params)
    const editor = useContentEditor(postAdmin, slug)

    return (
        <AdminShell title="Edit post" variant="editor">
            {editor.state.status === 'ready' ? (
                <PostForm
                    slug={slug}
                    initial={editor.state.initial}
                    onSave={editor.save}
                    onDelete={editor.remove}
                />
            ) : (
                <EditorLoading
                    backHref={postAdmin.paths.list}
                    backLabel={postAdmin.label}
                    noun={postAdmin.noun}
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
