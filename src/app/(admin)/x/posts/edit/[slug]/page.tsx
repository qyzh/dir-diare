'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import MarkdownEditor from '../../../_components/MarkdownEditor'
import UKButton from '@/components/ui/ukbtn'
import {
    readOnlyInputClassName,
    inputClassName,
    labelClassName,
} from '../../../_components/formStyles'
import TagPicker from '../../../_components/TagPicker'
import CitationEditor from '../../../_components/CitationEditor'
import FormActionBar from '../../../_components/ui/FormActionBar'
import SegmentedControl from '../../../_components/ui/SegmentedControl'
import { useToast } from '../../../_components/ui/Toaster'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    AlignLeftIcon,
    ArrowUpRight01Icon,
    Clock01Icon,
    File01Icon,
    HashIcon,
    Layers01Icon,
    Link02Icon,
    PenTool01Icon,
    QuoteUpIcon,
    SparklesIcon,
    Upload01Icon,
} from '@hugeicons/core-free-icons'
import { SUMMARY_PREVIEW_LENGTH } from '@/lib/constants'
import type { PostCitation } from '@/lib/posts'

type PostStatus = 'draft' | 'published'

function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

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
    const [status, setPostStatus] = useState<PostStatus>('draft')
    const [updatedAt, setUpdatedAt] = useState('')
    const [citation, setCitation] = useState<
        PostCitation | PostCitation[] | undefined
    >(undefined)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submissionError, setSubmissionError] = useState<string | null>(null)
    const [titleFocused, setTitleFocused] = useState(false)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        if (slug) {
            fetch(`/api/posts/${slug}`)
                .then((res) => {
                    if (!res.ok) throw new Error('Failed to fetch post data')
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
            if (!response.ok) throw new Error('Failed to update post')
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

    const wc = wordCount(content)
    const readingTime = Math.max(1, Math.ceil(wc / 200))
    const summaryLen = summary.length
    const titleLen = title.length

    if (isLoading) {
        return (
            <AdminShell title="Edit Post" backHref="/x/posts" backLabel="Posts">
                <div className="flex flex-col items-center justify-center py-24">
                    <p className="font-mono text-[9px] tracking-[0.22em] uppercase text-accent">
                        DIR-DIARE
                    </p>
                    <div className="mt-4 flex items-center gap-1.5">
                        {[0, 1, 2].map((i) => (
                            <span
                                key={i}
                                className="h-1 w-1 rounded-full bg-line"
                                style={{
                                    animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                                }}
                            />
                        ))}
                    </div>
                    <p className="mt-4 font-mono text-xs text-text-dim">
                        Loading manuscript…
                    </p>
                </div>
                <style>{`@keyframes pulse { 0%,100%{opacity:0.2;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }`}</style>
            </AdminShell>
        )
    }

    if (error) {
        return (
            <AdminShell title="Edit Post" backHref="/x/posts" backLabel="Posts">
                <div
                    className="flex gap-3 border border-danger-line bg-danger-bg px-4 py-4"
                    role="alert"
                >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-danger-line bg-danger-hover-bg font-mono text-[11px] text-danger">
                        !
                    </span>
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-danger">
                            Failed to load post
                        </p>
                        <p className="mt-1 font-mono text-xs leading-relaxed text-text-main">
                            {error}
                        </p>
                    </div>
                </div>
            </AdminShell>
        )
    }

    return (
        <AdminShell
            title={`Edit: ${title || slug}`}
            backHref="/x/posts"
            backLabel="Posts"
        >
            <style>{`
                @keyframes reveal-up { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
                @keyframes line-grow { from { transform:scaleX(0) } to { transform:scaleX(1) } }
            `}</style>

            {/* Editorial intro — edit variant */}
            <div
                className="mb-8 md:mb-10"
                style={{
                    animation: 'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) both',
                }}
            >
                <div className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6 md:pb-8">
                    <div className="min-w-0 flex-1">
                        <div className="mb-3 flex items-center gap-2.5">
                            <span className="inline-flex h-5 items-center gap-1.5 border border-accent/20 bg-accent/10 px-2 font-mono text-[8px] uppercase tracking-[0.16em] text-accent">
                                <HugeiconsIcon icon={SparklesIcon} size={10} />{' '}
                                Editing
                            </span>
                            <span
                                className="hidden h-px w-8 bg-line md:block"
                                aria-hidden
                            />
                            <span className="font-mono text-[9px] tracking-[0.14em] text-text-dim uppercase">
                                — Refine / Publish
                            </span>
                        </div>
                        <h2 className="max-w-[20ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[34px]">
                            Revise with
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                intention.
                            </span>
                        </h2>
                        <p className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] leading-relaxed text-text-dim">
                            <span className="inline-flex items-center gap-1.5 border border-line bg-bg-card px-2 py-1 text-[10px] tracking-[0.08em] text-text-mid">
                                <HugeiconsIcon icon={Link02Icon} size={11} /> /
                                {slug}
                            </span>
                            <span className="hidden text-line md:inline">
                                —
                            </span>
                            <span className="flex items-center gap-1.5">
                                <HugeiconsIcon
                                    icon={Clock01Icon}
                                    size={11}
                                    className="text-text-muted"
                                />
                                {publishedAt
                                    ? new Date(publishedAt).toLocaleDateString()
                                    : '—'}{' '}
                                → {status}
                            </span>
                        </p>
                    </div>
                    <div className="hidden shrink-0 md:block">
                        <div className="min-w-[184px] border border-line bg-bg-card p-4">
                            <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-text-dim">
                                Live meta
                            </p>
                            <div className="mt-3 grid grid-cols-3 gap-3">
                                <div>
                                    <p className="font-mono text-[17px] leading-none tracking-[-0.02em] text-text-bright tabular-nums">
                                        {wc}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Words
                                    </p>
                                </div>
                                <div className="border-l border-line pl-3">
                                    <p className="font-mono text-[17px] leading-none tracking-[-0.02em] text-text-bright tabular-nums">
                                        {readingTime}m
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Read
                                    </p>
                                </div>
                                <div className="border-l border-line pl-3">
                                    <p
                                        className={`font-mono text-[10px] leading-none tracking-[0.12em] uppercase ${status === 'published' ? 'text-success-bright' : 'text-text-dim'}`}
                                    >
                                        {status}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Status
                                    </p>
                                </div>
                            </div>
                            <div
                                className="mt-3 h-px w-full origin-left bg-accent/30"
                                style={{
                                    animation:
                                        'line-grow 0.8s cubic-bezier(0.16,1,0.3,1) 0.3s both',
                                }}
                            />
                            <p className="mt-2 flex items-center gap-1 font-mono text-[9px] tracking-[0.08em] text-text-muted">
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${status === 'published' ? 'bg-success-bright' : 'bg-text-dim'} transition-colors`}
                                />
                                {status === 'published'
                                    ? 'Live on /w — edits go public on save'
                                    : 'Draft — private until published'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.58fr_0.92fr] lg:items-start">
                    <div
                        className="space-y-6"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.08s both',
                        }}
                    >
                        <section className="relative overflow-hidden border border-line bg-bg-card">
                            <span
                                className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t border-accent/20"
                                aria-hidden
                            />
                            <span
                                className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r border-accent/15"
                                aria-hidden
                            />
                            <div className="flex items-center justify-between gap-4 border-b border-line bg-bg px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                        <HugeiconsIcon
                                            icon={PenTool01Icon}
                                            size={12}
                                        />
                                    </span>
                                    <div>
                                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                            01 — Manuscript
                                        </p>
                                        <p className="font-serif text-[12px] leading-none tracking-[-0.01em] text-text-mid">
                                            Title & story
                                        </p>
                                    </div>
                                </div>
                                <div className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.08em] text-line md:flex">
                                    <span
                                        className="h-px w-6 bg-line"
                                        aria-hidden
                                    />
                                    markdown · mdx
                                </div>
                            </div>
                            <div className="space-y-7 p-5 md:p-6">
                                <div>
                                    <div className="mb-2 flex items-baseline justify-between gap-3">
                                        <label
                                            htmlFor="post-title"
                                            className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim"
                                        >
                                            Title{' '}
                                            <span className="text-danger">
                                                *
                                            </span>
                                        </label>
                                        <span className="font-mono text-[9px] tracking-[0.08em] text-line tabular-nums">
                                            {titleLen} chars
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <input
                                            id="post-title"
                                            type="text"
                                            value={title}
                                            onChange={(e) =>
                                                setTitle(e.target.value)
                                            }
                                            onFocus={() =>
                                                setTitleFocused(true)
                                            }
                                            onBlur={() =>
                                                setTitleFocused(false)
                                            }
                                            required
                                            placeholder="An honest title…"
                                            className="w-full border-0 border-b bg-transparent px-0 pb-3 pt-1 font-serif text-[28px] leading-[0.95] tracking-[-0.03em] text-text-bright caret-accent placeholder:text-text-muted/35 focus:outline-none md:text-[34px]"
                                            style={{
                                                borderBottomColor: titleFocused
                                                    ? 'var(--color-accent)'
                                                    : 'var(--color-line)',
                                                transition:
                                                    'border-color 200ms cubic-bezier(0.16,1,0.3,1)',
                                            }}
                                        />
                                        <span
                                            className="pointer-events-none absolute bottom-0 left-0 h-px bg-accent origin-left transition-transform duration-300"
                                            style={{
                                                width: '100%',
                                                transform: titleFocused
                                                    ? 'scaleX(1)'
                                                    : 'scaleX(0)',
                                            }}
                                            aria-hidden
                                        />
                                    </div>
                                    <p className="mt-2.5 flex items-center gap-1.5 font-mono text-[10px] leading-relaxed text-text-dim">
                                        <HugeiconsIcon
                                            icon={HashIcon}
                                            size={11}
                                            className="shrink-0 text-text-muted"
                                        />
                                        Slug is fixed — change the title, the
                                        URL stays /w/{slug}
                                    </p>
                                </div>
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <label
                                            className={
                                                labelClassName + ' !mb-0'
                                            }
                                        >
                                            Content — Markdown
                                        </label>
                                        <span className="hidden font-mono text-[9px] tracking-[0.08em] text-line md:inline">
                                            {wc} words · {content.length} chars
                                            · ~{readingTime} min
                                        </span>
                                    </div>
                                    <div className="overflow-hidden border border-line">
                                        <MarkdownEditor
                                            value={content}
                                            onChange={setContent}
                                            rows={20}
                                        />
                                    </div>
                                    <p className="mt-2 font-mono text-[9px] tracking-[0.06em] text-text-muted md:hidden">
                                        {wc} words · ~{readingTime} min read
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section className="border border-line bg-bg-card p-5 lg:hidden">
                            <div className="mb-3 flex items-center gap-2">
                                <HugeiconsIcon
                                    icon={AlignLeftIcon}
                                    size={12}
                                    className="text-text-dim"
                                />
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                    02 — Summary
                                </p>
                            </div>
                            <label
                                htmlFor="post-summary-mobile"
                                className={labelClassName}
                            >
                                Summary
                            </label>
                            <textarea
                                id="post-summary-mobile"
                                rows={4}
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                                className={`${inputClassName} resize-none`}
                                placeholder="Brief summary — used for previews, cards, and search."
                            />
                            <div className="mt-2 flex items-center justify-between">
                                <p className="font-mono text-[9px] tracking-[0.08em] text-text-dim">
                                    Keep it under the bar for clean cards.
                                </p>
                                <span
                                    className={`font-mono text-[10px] tabular-nums ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'text-danger' : 'text-text-dim'}`}
                                >
                                    {summaryLen} / {SUMMARY_PREVIEW_LENGTH}
                                </span>
                            </div>
                        </section>
                    </div>

                    <div
                        className="space-y-4 lg:sticky lg:top-[76px]"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.14s both',
                        }}
                    >
                        <section className="relative overflow-hidden border border-line bg-bg-card">
                            <span
                                className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r border-t border-accent/15"
                                aria-hidden
                            />
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                            <HugeiconsIcon
                                                icon={Layers01Icon}
                                                size={12}
                                            />
                                        </span>
                                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                            Publishing
                                        </p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[8px] uppercase tracking-[0.14em] ${status === 'published' ? 'border-success-line bg-success-bg text-success-bright' : 'border-line bg-bg text-text-dim'}`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${status === 'published' ? 'bg-success-bright' : 'bg-text-dim'}`}
                                        />
                                        {status}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-4 p-5">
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
                                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.06em] text-text-muted">
                                        Immutable — used in /w/{slug}
                                    </p>
                                </div>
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
                                                    <HugeiconsIcon
                                                        icon={File01Icon}
                                                        size={12}
                                                    />
                                                ),
                                            },
                                            {
                                                value: 'published',
                                                label: 'Published',
                                                activeTone: 'success',
                                                icon: (
                                                    <HugeiconsIcon
                                                        icon={Upload01Icon}
                                                        size={12}
                                                    />
                                                ),
                                            },
                                        ]}
                                        value={status}
                                        onChange={setPostStatus}
                                    />
                                    <div
                                        className={`mt-3 flex gap-2 border px-2.5 py-2 ${status === 'published' ? 'border-success-line bg-success-bg' : 'border-line bg-bg'}`}
                                    >
                                        <span
                                            className={`mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full ${status === 'published' ? 'bg-success-bright' : 'bg-text-dim'}`}
                                        />
                                        <p className="font-mono text-[10px] leading-relaxed text-text-dim">
                                            {status === 'published' ? (
                                                <>
                                                    <span className="font-medium text-success-bright">
                                                        Live on /w
                                                    </span>{' '}
                                                    — changes go public on save.
                                                </>
                                            ) : (
                                                <>
                                                    Saved privately — publish
                                                    when ready.
                                                </>
                                            )}
                                        </p>
                                    </div>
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
                                <div className="hidden border-t border-dashed border-line pt-4 lg:block">
                                    <div className="flex items-center justify-between">
                                        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-text-dim">
                                            Manuscript health
                                        </p>
                                        <HugeiconsIcon
                                            icon={ArrowUpRight01Icon}
                                            size={10}
                                            className="text-line"
                                        />
                                    </div>
                                    <div className="mt-3 grid grid-cols-3 gap-2">
                                        {[
                                            { k: 'Words', v: String(wc) },
                                            {
                                                k: 'Chars',
                                                v: String(content.length),
                                            },
                                            { k: 'Read', v: `${readingTime}m` },
                                        ].map((s) => (
                                            <div
                                                key={s.k}
                                                className="border border-line bg-bg px-2.5 py-2"
                                            >
                                                <p className="font-mono text-[12px] leading-none tracking-[-0.02em] text-text-main tabular-nums">
                                                    {s.v}
                                                </p>
                                                <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.14em] text-text-dim">
                                                    {s.k}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="border border-line bg-bg-card">
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                        <HugeiconsIcon
                                            icon={HashIcon}
                                            size={12}
                                        />
                                    </span>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                        Organize
                                    </p>
                                </div>
                            </div>
                            <div className="p-5">
                                <TagPicker selected={tags} onChange={setTags} />
                                {tags.length > 0 && (
                                    <p className="mt-3 font-mono text-[10px] leading-relaxed text-text-dim">
                                        <span className="text-accent">
                                            {tags.length}
                                        </span>{' '}
                                        tag{tags.length > 1 ? 's' : ''} selected
                                    </p>
                                )}
                            </div>
                        </section>

                        <section className="border border-line bg-bg-card">
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                        <HugeiconsIcon
                                            icon={QuoteUpIcon}
                                            size={12}
                                        />
                                    </span>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                        Reference
                                    </p>
                                </div>
                            </div>
                            <div className="p-5">
                                <CitationEditor
                                    value={citation}
                                    onChange={setCitation}
                                />
                            </div>
                        </section>

                        <section className="hidden border border-line bg-bg-card lg:block">
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                            <HugeiconsIcon
                                                icon={AlignLeftIcon}
                                                size={12}
                                            />
                                        </span>
                                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                            Summary
                                        </p>
                                    </div>
                                    <span
                                        className={`font-mono text-[10px] tabular-nums ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'text-danger' : summaryLen > SUMMARY_PREVIEW_LENGTH * 0.85 ? 'text-warning' : 'text-text-dim'}`}
                                    >
                                        {summaryLen}/{SUMMARY_PREVIEW_LENGTH}
                                    </span>
                                </div>
                            </div>
                            <div className="p-5">
                                <label
                                    htmlFor="post-summary"
                                    className={labelClassName}
                                >
                                    Preview copy
                                </label>
                                <textarea
                                    id="post-summary"
                                    rows={4}
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    className={`${inputClassName} resize-none`}
                                    placeholder="Brief summary — cards, previews, and search use this."
                                />
                                <div className="mt-2.5">
                                    <div className="h-1 w-full overflow-hidden bg-bg">
                                        <div
                                            className={`h-full transition-all duration-300 ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'bg-danger' : summaryLen > SUMMARY_PREVIEW_LENGTH * 0.85 ? 'bg-warning' : 'bg-accent'}`}
                                            style={{
                                                width: `${Math.min(100, (summaryLen / SUMMARY_PREVIEW_LENGTH) * 100)}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="mt-2 font-mono text-[9px] leading-relaxed tracking-[0.06em] text-text-dim">
                                        Keep it under the bar for clean cards.
                                    </p>
                                </div>
                            </div>
                        </section>

                        <div className="border border-dashed border-line bg-bg px-4 py-3">
                            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-dim">
                                Timeline
                            </p>
                            <div className="mt-2 space-y-1 font-mono text-[10px] leading-relaxed text-text-muted">
                                <p className="flex items-center gap-1.5">
                                    <HugeiconsIcon
                                        icon={Clock01Icon}
                                        size={11}
                                        className="text-text-dim"
                                    />{' '}
                                    Published —{' '}
                                    {publishedAt
                                        ? new Date(publishedAt).toLocaleString()
                                        : '—'}
                                </p>
                                <p className="flex items-center gap-1.5">
                                    <HugeiconsIcon
                                        icon={Clock01Icon}
                                        size={11}
                                        className="text-text-dim"
                                    />{' '}
                                    Updated —{' '}
                                    {updatedAt
                                        ? new Date(updatedAt).toLocaleString()
                                        : '—'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {submissionError && (
                    <div
                        className="flex gap-3 border border-danger-line bg-danger-bg px-4 py-3"
                        role="alert"
                        style={{
                            animation:
                                'reveal-up 0.35s cubic-bezier(0.16,1,0.3,1) both',
                        }}
                    >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-danger-line bg-danger-hover-bg text-danger">
                            !
                        </span>
                        <div className="min-w-0">
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-danger">
                                Couldn&apos;t update post
                            </p>
                            <p className="mt-1 font-mono text-xs leading-relaxed text-text-main">
                                {submissionError}
                            </p>
                        </div>
                    </div>
                )}

                <div
                    style={{
                        animation:
                            'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.2s both',
                    }}
                >
                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/posts')}
                            className="font-mono text-sm tracking-[0.06em] text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton
                            type="submit"
                            disabled={isSubmitting}
                            variant={
                                status === 'published' ? 'primary' : 'secondary'
                            }
                        >
                            {isSubmitting
                                ? 'Updating…'
                                : status === 'published'
                                  ? 'Publish changes'
                                  : 'Save draft'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
