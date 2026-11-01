'use client'

import { postsApi } from '@/lib/admin-api'
import { useToast } from '../../_components/ui/Toaster'
import AdminShell from '../../_components/AdminShell'
import PostForm, {
    EMPTY_POST,
    type PostFormValues,
} from '../../_components/PostForm'

export default function CreatePostPage() {
    const { toast } = useToast()

    const save = async (v: PostFormValues) => {
        try {
            await postsApi.create({
                title: v.title,
                tags: v.tags,
                content: v.content,
                summary: v.summary,
                status: v.status,
                ...(v.citation ? { citation: v.citation } : {}),
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t create post'
            )
            throw err
        }
        toast('success', `“${v.title || 'Post'}” created`)
    }

    return (
        <AdminShell title="New post" variant="editor">
            <PostForm
                initial={EMPTY_POST}
                onSave={save}
                redirectAfterSave="/x/posts"
            />
        </AdminShell>
    )
}
