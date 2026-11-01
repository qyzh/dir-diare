'use client'

import { tagsApi } from '@/lib/admin-api'
import { use, useEffect, useState } from 'react'
import AdminShell from '../../../_components/AdminShell'
import TagForm, { type TagFormValues } from '../../../_components/TagForm'
import { useToast } from '../../../_components/ui/Toaster'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditTagPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const { toast } = useToast()
    const [initial, setInitial] = useState<TagFormValues | null>(null)
    const [slug, setSlug] = useState('')
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let live = true
        tagsApi
            .list()
            .then((tags) => {
                if (!live) return
                const tag = tags.find((t) => t._id === id)
                if (!tag) return setError('This tag no longer exists.')
                setSlug(tag.slug)
                setInitial({
                    name: tag.name,
                    description: tag.description ?? '',
                    icon: tag.icon ?? '',
                })
            })
            .catch(
                () => live && setError('Check your connection and try again.')
            )
        return () => {
            live = false
        }
    }, [id])

    const save = async (v: TagFormValues) => {
        if (!v.name.trim()) throw new Error('Give the tag a name.')
        try {
            await tagsApi.update(id, {
                name: v.name.trim(),
                description: v.description.trim(),
                icon: v.icon,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t save tag'
            )
            throw err
        }
        toast('success', `“${v.name.trim()}” saved`)
    }

    if (error || !initial) {
        return (
            <AdminShell title="Edit tag" variant="editor">
                <EditorLoading
                    backHref="/x/tags"
                    backLabel="Tags"
                    noun="tag"
                    error={error}
                />
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit tag" variant="editor">
            <TagForm slug={slug} initial={initial} onSave={save} />
        </AdminShell>
    )
}
