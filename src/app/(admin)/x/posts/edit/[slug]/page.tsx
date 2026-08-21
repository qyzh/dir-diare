'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import MarkdownEditor from '../../../_components/MarkdownEditor'
import UKButton from '@/components/ui/ukbtn'
import {
    inputClassName,
    readOnlyInputClassName,
    labelClassName,
} from '../../../_components/formStyles'
import TagPicker from '../../../_components/TagPicker'
import CitationEditor from '../../../_components/CitationEditor'
import FormActionBar from '../../../_components/ui/FormActionBar'
import { useToast } from '../../../_components/ui/Toaster'
import type { PostCitation } from '@/lib/posts'

export default function EditPostPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = use(params)
    const [title, setTitle] = useState('')
    const [tags, setTags] = useState<string[]>([])
    const [content, setContent] = useState('')
    const [summary, setSummary] = useState('')
    const [publishedAt, setPublishedAt] = useState('')
    const [author, setAuthor] = useState('')
    const [status, setPostStatus] = useState('draft')
    const [updatedAt, setUpdatedAt] = useState('')
    const [citation, setCitation] = useState<PostCitation | undefined>(
        undefined
    )
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submissionError, setSubmissionError] = useState<string | null>(null)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        if (slug) {
            fetch(`/api/posts/${slug}`)
                .then((res) => {
                    if (!res.ok) {
                        throw new Error('Failed to fetch post data')
                    }
                    return res.json()
                })
                .then((data) => {
                    if (data) {
                        setTitle(data.title)
                        setTags(Array.isArray(data.tags) ? data.tags : [])
                        setContent(data.content)
                        setSummary(data.summary || '')
                        setPublishedAt(data.publishedAt)
                        setAuthor(data.author || '')
                        setPostStatus(data.status || 'draft')
                        setUpdatedAt(data.updatedAt || '')
                        setCitation(data.citation ?? undefined)
                    }
                    setIsLoading(false)
                })
                .catch((err) => {
                    setError(err.message)
                    setIsLoading(false)
                })
        }
    }, [slug])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)
        setSubmissionError(null)

        try {
            const response = await fetch(`/api/posts/${slug}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    tags,
                    content,
                    summary,
                    author,
                    status,
                    citation: citation ?? null,
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to update post')
            }

            toast('success', `“${title || 'Post'}” updated`)
            router.push('/x/posts')
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'An unknown error occurred'
            setSubmissionError(message)
            toast('danger', message)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <AdminShell
            title={isLoading ? 'Edit Post' : `Edit: ${title}`}
            backHref="/x/posts"
            backLabel="Posts"
        >
            {isLoading ? (
                <p className="text-text-muted font-mono">Loading post...</p>
            ) : error ? (
                <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                    {error}
                </p>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <section className="border border-line bg-bg-card p-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className={labelClassName}>
                                            Title
                                        </label>
                                        <input
                                            type="text"
                                            value={title}
                                            onChange={(e) =>
                                                setTitle(e.target.value)
                                            }
                                            className={inputClassName}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClassName}>
                                            Content (Markdown)
                                        </label>
                                        <MarkdownEditor
                                            value={content}
                                            onChange={setContent}
                                            rows={20}
                                        />
                                    </div>
                                </div>
                            </section>
                        </div>

                        <div className="space-y-6">
                            <section className="border border-line bg-bg-card p-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className={labelClassName}>
                                            Slug
                                        </label>
                                        <input
                                            type="text"
                                            value={slug}
                                            readOnly
                                            className={readOnlyInputClassName}
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClassName}>
                                            Status
                                        </label>
                                        <select
                                            value={status}
                                            onChange={(e) =>
                                                setPostStatus(
                                                    e.target.value as
                                                        'draft' | 'published'
                                                )
                                            }
                                            className={inputClassName}
                                        >
                                            <option value="draft">Draft</option>
                                            <option value="published">
                                                Published
                                            </option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelClassName}>
                                            Author
                                        </label>
                                        <input
                                            type="text"
                                            value={author}
                                            onChange={(e) =>
                                                setAuthor(e.target.value)
                                            }
                                            className={inputClassName}
                                        />
                                    </div>
                                    <TagPicker
                                        selected={tags}
                                        onChange={setTags}
                                    />
                                    <CitationEditor
                                        value={citation}
                                        onChange={setCitation}
                                    />
                                    <div>
                                        <label className={labelClassName}>
                                            Summary
                                        </label>
                                        <textarea
                                            rows={4}
                                            value={summary}
                                            onChange={(e) =>
                                                setSummary(e.target.value)
                                            }
                                            className={inputClassName}
                                        />
                                    </div>
                                    <div className="pt-2 border-t border-line">
                                        <p className="text-[10px] text-text-dim uppercase tracking-tighter font-mono">
                                            Published:{' '}
                                            {new Date(
                                                publishedAt
                                            ).toLocaleString()}
                                        </p>
                                        <p className="text-[10px] text-text-dim uppercase tracking-tighter font-mono">
                                            Updated:{' '}
                                            {new Date(
                                                updatedAt
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>

                    {submissionError && (
                        <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                            {submissionError}
                        </p>
                    )}

                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/posts')}
                            className="font-mono text-sm text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Updating...' : 'Update Post'}
                        </UKButton>
                    </FormActionBar>
                </form>
            )}
        </AdminShell>
    )
}
