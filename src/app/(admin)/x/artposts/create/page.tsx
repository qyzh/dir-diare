'use client'

import { artPostsApi } from '@/lib/admin-api'
import AdminShell from '../../_components/AdminShell'
import ProjectForm, {
    EMPTY_PROJECT,
    type ProjectFormValues,
} from '../../_components/ProjectForm'
import { fromDateTimeLocal } from '../../_components/dateTimeLocal'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateArtPostPage() {
    const { toast } = useToast()

    const save = async (v: ProjectFormValues) => {
        try {
            await artPostsApi.create({
                title: v.title,
                slug: v.slug,
                tags: v.tags,
                content: v.content,
                summary: v.summary,
                image: v.image,
                liveUrl: v.liveUrl,
                repoUrl: v.repoUrl,
                publishedAt:
                    fromDateTimeLocal(v.publishedAt) ??
                    new Date().toISOString(),
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t create project'
            )
            throw err
        }
        toast('success', `“${v.title || 'Project'}” created`)
    }

    return (
        <AdminShell title="New project" variant="editor">
            <ProjectForm
                isNew
                initial={EMPTY_PROJECT}
                onSave={save}
                redirectAfterSave="/x/artposts"
            />
        </AdminShell>
    )
}
