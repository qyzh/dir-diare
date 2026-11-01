'use client'

import { tagsApi } from '@/lib/admin-api'
import AdminShell from '../../_components/AdminShell'
import TagForm, {
    EMPTY_TAG,
    type TagFormValues,
} from '../../_components/TagForm'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateTagPage() {
    const { toast } = useToast()

    const save = async (v: TagFormValues) => {
        if (!v.name.trim()) throw new Error('Give the tag a name.')
        try {
            await tagsApi.create({
                name: v.name.trim(),
                description: v.description.trim(),
                icon: v.icon,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t create tag'
            )
            throw err
        }
        toast('success', `“${v.name.trim()}” created`)
    }

    return (
        <AdminShell title="New tag" variant="editor">
            <TagForm
                isNew
                initial={EMPTY_TAG}
                onSave={save}
                redirectAfterSave="/x/tags"
            />
        </AdminShell>
    )
}
