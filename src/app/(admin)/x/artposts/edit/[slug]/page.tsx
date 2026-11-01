'use client'

import { artPostsApi } from '@/lib/admin-api'
import { use, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import ProjectForm, {
    type ProjectFormValues,
} from '../../../_components/ProjectForm'
import {
    fromDateTimeLocal,
    toDateTimeLocal,
} from '../../../_components/dateTimeLocal'
import { useToast } from '../../../_components/ui/Toaster'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditArtPostPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const [initial, setInitial] = useState<ProjectFormValues | null>(null)
    const [error, setError] = useState<string | null>(null)
    // The address the project is saved under, and the dates as loaded:
    // dates are only sent when they changed.
    const saved = useRef({ slug, publishedAt: '', updatedAt: '' })

    useEffect(() => {
        let live = true
        artPostsApi
            .get(slug)
            .then((d) => {
                if (!live) return
                const publishedAt = toDateTimeLocal(d.publishedAt || '')
                const updatedAt = toDateTimeLocal(d.updatedAt || '')
                saved.current = { slug: d.slug, publishedAt, updatedAt }
                setInitial({
                    title: d.title,
                    slug: d.slug,
                    tags: Array.isArray(d.tags) ? d.tags : [],
                    content: d.content,
                    summary: d.summary || '',
                    image: d.image || '',
                    liveUrl: d.liveUrl || '',
                    repoUrl: d.repoUrl || '',
                    publishedAt,
                    updatedAt,
                })
            })
            .catch((err: Error) => live && setError(err.message))
        return () => {
            live = false
        }
    }, [slug])

    const save = async (v: ProjectFormValues) => {
        const was = saved.current
        try {
            await artPostsApi.update(was.slug, {
                title: v.title,
                slug: v.slug,
                tags: v.tags,
                content: v.content,
                summary: v.summary,
                image: v.image,
                liveUrl: v.liveUrl,
                repoUrl: v.repoUrl,
                publishedAt:
                    v.publishedAt !== was.publishedAt
                        ? fromDateTimeLocal(v.publishedAt)
                        : undefined,
                updatedAt:
                    v.updatedAt !== was.updatedAt
                        ? fromDateTimeLocal(v.updatedAt)
                        : undefined,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t save project'
            )
            throw err
        }
        saved.current = {
            slug: v.slug,
            publishedAt: v.publishedAt,
            updatedAt: v.updatedAt,
        }
        toast('success', `“${v.title || 'Project'}” saved`)
        if (v.slug !== was.slug) {
            router.replace(`/x/artposts/edit/${encodeURIComponent(v.slug)}`)
        }
    }

    const remove = async () => {
        try {
            await artPostsApi.remove(saved.current.slug)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t delete project'
            )
            throw err
        }
        toast('success', 'Project deleted')
        router.push('/x/artposts')
    }

    if (error || !initial) {
        return (
            <AdminShell title="Edit project" variant="editor">
                <EditorLoading
                    backHref="/x/artposts"
                    backLabel="Projects"
                    noun="project"
                    error={error}
                />
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit project" variant="editor">
            <ProjectForm initial={initial} onSave={save} onDelete={remove} />
        </AdminShell>
    )
}
