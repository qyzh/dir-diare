'use client'

import AdminShell from '../../_components/shell/AdminShell'
import PostForm from '../../_components/forms/PostForm'
import { postAdmin } from '../../_components/content/kinds/posts'
import { useContentCreator } from '../../_components/content/useContentCreator'

export default function CreatePostPage() {
    const creator = useContentCreator(postAdmin)

    return (
        <AdminShell title="New post" variant="editor">
            <PostForm initial={creator.initial} onSave={creator.save} />
        </AdminShell>
    )
}
