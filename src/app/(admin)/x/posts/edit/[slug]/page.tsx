'use client'

import { postsApi } from '@/lib/admin-api'
import { useEffect, useRef, use, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import PostForm, { type PostFormValues } from '../../../_components/PostForm'
import {
    toDateTimeLocal,
    fromDateTimeLocal,
} from '../../../_components/dateTimeLocal'
import { useToast } from '../../../_components/ui/Toaster'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditPostPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = use(params)
    const [initial, setInitial] = useState<PostFormValues | null>(null)
    const [error, setError] = useState<string | null>(null)
    // Dates are only sent when they changed; after a save they count as loaded.
    const loadedDates = useRef({ publishedAt: '', updatedAt: '' })
    const { toast } = useToast()
    const router = useRouter()

    useEffect(() => {
        let live = true
        postsApi
            .get(slug)
            .then((data) => {
                if (!live) return
                const publishedAt = toDateTimeLocal(data.publishedAt || '')
                const updatedAt = toDateTimeLocal(data.updatedAt || '')
                loadedDates.current = { publishedAt, updatedAt }
                setInitial({
                    title: data.title,
                    tags: Array.isArray(data.tags) ? data.tags : [],
                    content: data.content,
                    summary: data.summary || '',
                    status: data.status || 'draft',
                    citation: data.citation ?? undefined,
                    publishedAt,
                    updatedAt,
                })
            })
            .catch((err: Error) => live && setError(err.message))
        return () => {
            live = false
        }
    }, [slug])

    const save = async (v: PostFormValues) => {
        const loaded = loadedDates.current
        try {
            await postsApi.update(slug, {
                title: v.title,
                tags: v.tags,
                content: v.content,
                summary: v.summary,
                status: v.status,
                citation: v.citation ?? null,
                publishedAt:
                    v.publishedAt !== loaded.publishedAt
                        ? fromDateTimeLocal(v.publishedAt)
                        : undefined,
                updatedAt:
                    v.updatedAt !== loaded.updatedAt
                        ? fromDateTimeLocal(v.updatedAt)
                        : undefined,
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t save post'
            )
            throw err
        }
        loadedDates.current = {
            publishedAt: v.publishedAt,
            updatedAt: v.updatedAt,
        }
        toast(
            'success',
            v.status === 'published'
                ? `“${v.title || 'Post'}” saved and live`
                : `“${v.title || 'Post'}” saved as draft`
        )
    }

    const remove = async () => {
        try {
            await postsApi.remove(slug)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t delete post'
            )
            throw err
        }
        toast('success', 'Post deleted')
        router.push('/x/posts')
    }

    if (error || !initial) {
        return (
            <AdminShell title="Edit post" variant="editor">
                <EditorLoading
                    backHref="/x/posts"
                    backLabel="Posts"
                    noun="post"
                    error={error}
                />
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit post" variant="editor">
            <PostForm
                slug={slug}
                initial={initial}
                onSave={save}
                onDelete={remove}
            />
        </AdminShell>
    )
}
