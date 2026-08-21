'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../_components/AdminShell'
import MarkdownEditor from '../../_components/MarkdownEditor'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../_components/formStyles'
import TagPicker from '../../_components/TagPicker'
import CitationEditor from '../../_components/CitationEditor'
import FormActionBar from '../../_components/ui/FormActionBar'
import SegmentedControl from '../../_components/ui/SegmentedControl'
import { useToast } from '../../_components/ui/Toaster'
import { FileText, Upload } from 'lucide-react'
import { SUMMARY_PREVIEW_LENGTH } from '@/lib/constants'
import type { PostCitation } from '@/lib/posts'

type PostStatus = 'draft' | 'published'

export default function CreatePostPage() {
    const [title, setTitle] = useState('')
    const [tags, setTags] = useState<string[]>([])
    const [content, setContent] = useState('')
    const [summary, setSummary] = useState('')
    const summaryEditedRef = useRef(false)
    const [postStatus, setPostStatus] = useState<PostStatus>('draft')
    const [citation, setCitation] = useState<PostCitation | undefined>(
        undefined
    )
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        if (!summaryEditedRef.current) {
            setSummary(content.slice(0, SUMMARY_PREVIEW_LENGTH))
        }
    }, [content])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        try {
            const response = await fetch('/api/posts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    tags,
                    content,
                    summary,
                    status: postStatus,
                    ...(citation ? { citation } : {}),
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to create post')
            }

            toast('success', `“${title || 'Post'}” created`)
            router.push('/x/posts')
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'An unknown error occurred'
            setError(message)
            toast('danger', message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AdminShell
            title="Create New Post"
            backHref="/x/posts"
            backLabel="Posts"
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <section className="border border-line bg-bg-card p-6">
                            <div className="space-y-4">
                                <div>
                                    <label
                                        htmlFor="post-title"
                                        className={labelClassName}
                                    >
                                        Title
                                    </label>
                                    <input
                                        id="post-title"
                                        type="text"
                                        value={title}
                                        onChange={(e) =>
                                            setTitle(e.target.value)
                                        }
                                        className={inputClassName}
                                        required
                                        placeholder="Post title..."
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="post-content"
                                        className={labelClassName}
                                    >
                                        Content (Markdown)
                                    </label>
                                    <MarkdownEditor
                                        value={content}
                                        onChange={setContent}
                                        rows={20}
                                        placeholder="Write your story..."
                                    />
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="space-y-6">
                        <section className="border border-line bg-bg-card p-6">
                            <div className="space-y-4">
                                <div>
                                    <span className={labelClassName}>
                                        Status
                                    </span>
                                    <SegmentedControl<PostStatus>
                                        ariaLabel="Post status"
                                        options={[
                                            {
                                                value: 'draft',
                                                label: 'Draft',
                                                activeTone: 'neutral',
                                                icon: (
                                                    <FileText
                                                        size={12}
                                                        strokeWidth={1.75}
                                                    />
                                                ),
                                            },
                                            {
                                                value: 'published',
                                                label: 'Published',
                                                activeTone: 'success',
                                                icon: (
                                                    <Upload
                                                        size={12}
                                                        strokeWidth={1.75}
                                                    />
                                                ),
                                            },
                                        ]}
                                        value={postStatus}
                                        onChange={setPostStatus}
                                    />
                                    <p className="mt-2 font-mono text-[10px] leading-relaxed text-text-dim">
                                        {postStatus === 'published'
                                            ? 'Goes live immediately on /w.'
                                            : 'Saved privately — publish when ready.'}
                                    </p>
                                </div>
                                <TagPicker selected={tags} onChange={setTags} />
                                <CitationEditor
                                    value={citation}
                                    onChange={setCitation}
                                />
                                <div>
                                    <label
                                        htmlFor="post-summary"
                                        className={labelClassName}
                                    >
                                        Summary
                                    </label>
                                    <textarea
                                        id="post-summary"
                                        rows={4}
                                        value={summary}
                                        onChange={(e) => {
                                            summaryEditedRef.current = true
                                            setSummary(e.target.value)
                                        }}
                                        className={inputClassName}
                                        placeholder="Brief summary..."
                                    />
                                </div>
                            </div>
                        </section>
                    </div>
                </div>

                {error && (
                    <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                        {error}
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
                    <UKButton
                        type="submit"
                        disabled={isLoading}
                        variant={
                            postStatus === 'published' ? 'primary' : 'secondary'
                        }
                    >
                        {isLoading
                            ? 'Creating…'
                            : postStatus === 'published'
                              ? 'Publish post'
                              : 'Save draft'}
                    </UKButton>
                </FormActionBar>
            </form>
        </AdminShell>
    )
}
