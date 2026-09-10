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
import { HugeiconsIcon } from '@hugeicons/react'
import {
    AlignLeftIcon,
    ArrowUpRight01Icon,
    File01Icon,
    HashIcon,
    Layers01Icon,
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

export default function CreatePostPage() {
    const [title, setTitle] = useState('')
    const [tags, setTags] = useState<string[]>([])
    const [content, setContent] = useState('')
    const [summary, setSummary] = useState('')
    const summaryEditedRef = useRef(false)
    const [postStatus, setPostStatus] = useState<PostStatus>('draft')
    const [citation, setCitation] = useState<
        PostCitation | PostCitation[] | undefined
    >(undefined)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [titleFocused, setTitleFocused] = useState(false)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        if (!summaryEditedRef.current) {
            setSummary(content.slice(0, SUMMARY_PREVIEW_LENGTH))
        }
    }, [content])

    const wc = wordCount(content)
    const readingTime = Math.max(1, Math.ceil(wc / 200))
    const titleLen = title.length
    const summaryLen = summary.length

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
            <style>{`
                @keyframes reveal-up {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes line-grow {
                    from { transform: scaleX(0); }
                    to { transform: scaleX(1); }
                }
            `}</style>

            {/* ── Editorial intro — asymmetric, intentional whitespace ── */}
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
                                <HugeiconsIcon icon={SparklesIcon} size={10} />
                                New writing
                            </span>
                            <span
                                className="hidden h-px w-8 bg-line md:block"
                                aria-hidden
                            />
                            <span className="font-mono text-[9px] tracking-[0.14em] text-text-dim uppercase">
                                — 01 / Compose
                            </span>
                        </div>
                        <h2 className="max-w-[18ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[34px]">
                            Give the thought
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                a shape.
                            </span>
                        </h2>
                        <p className="mt-3 max-w-[44ch] font-mono text-[11px] leading-relaxed text-text-dim">
                            Draft in Markdown + MDX. Publish when it feels
                            finished — the manuscript lives privately until you
                            ship it to <span className="text-text-mid">/w</span>
                            .
                        </p>
                    </div>

                    {/* Live manuscript meta — desktop only */}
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
                                        className={`font-mono text-[10px] leading-none tracking-[0.12em] uppercase ${postStatus === 'published' ? 'text-success-bright' : 'text-text-dim'}`}
                                    >
                                        {postStatus}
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
                                    className={`h-1.5 w-1.5 rounded-full ${postStatus === 'published' ? 'bg-success-bright' : 'bg-text-dim'} transition-colors`}
                                />
                                {postStatus === 'published'
                                    ? 'Will go live on /w immediately'
                                    : 'Private draft — no one sees it yet'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* ── Main grid — intentional asymmetry: manuscript breathes, sidebar locks ── */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.58fr_0.92fr] lg:items-start">
                    {/* LEFT — manuscript */}
                    <div
                        className="space-y-6"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.08s both',
                        }}
                    >
                        <section className="relative overflow-hidden border border-line bg-bg-card">
                            {/* subtle corner hairline */}
                            <span
                                className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t border-accent/20"
                                aria-hidden
                            />
                            <span
                                className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r border-accent/15"
                                aria-hidden
                            />

                            {/* Section header */}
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
                                {/* Title — editorial, large serif, not the generic input */}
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
                                        {/* focus line */}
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
                                        Shown on /w, in feeds, and as the page
                                        title. Keep it tight.
                                    </p>
                                </div>

                                {/* Content */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <label
                                            htmlFor="post-content"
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
                                            rows={22}
                                            placeholder="Write your story…

Tip: select text then hit a toolbar chip — callouts, quotes, marks, TagUser01Icon and Cite wrap the selection."
                                        />
                                    </div>
                                    <p className="mt-2 font-mono text-[9px] leading-relaxed tracking-[0.06em] text-text-muted md:hidden">
                                        {wc} words · ~{readingTime} min read
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Mobile-only: summary lives here for flow, hidden on lg where sidebar handles it */}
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
                                onChange={(e) => {
                                    summaryEditedRef.current = true
                                    setSummary(e.target.value)
                                }}
                                className={`${inputClassName} resize-none`}
                                placeholder="Brief summary — used for previews, cards, and search."
                            />
                            <div className="mt-2 flex items-center justify-between">
                                <p className="font-mono text-[9px] tracking-[0.08em] text-text-dim">
                                    Auto-filled from content until you edit.
                                </p>
                                <span
                                    className={`font-mono text-[10px] tabular-nums ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'text-danger' : 'text-text-dim'}`}
                                >
                                    {summaryLen} / {SUMMARY_PREVIEW_LENGTH}
                                </span>
                            </div>
                        </section>
                    </div>

                    {/* RIGHT — sticky publishing rail */}
                    <div
                        className="space-y-4 lg:sticky lg:top-[76px]"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.14s both',
                        }}
                    >
                        {/* Publishing */}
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
                                        className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[8px] uppercase tracking-[0.14em] ${postStatus === 'published' ? 'border-success-line bg-success-bg text-success-bright' : 'border-line bg-bg text-text-dim'}`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${postStatus === 'published' ? 'bg-success-bright' : 'bg-text-dim'}`}
                                        />
                                        {postStatus}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-4 p-5">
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
                                        value={postStatus}
                                        onChange={setPostStatus}
                                    />
                                    <div
                                        className={`mt-3 flex gap-2 border px-2.5 py-2 ${postStatus === 'published' ? 'border-success-line bg-success-bg' : 'border-line bg-bg'}`}
                                    >
                                        <span
                                            className={`mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full ${postStatus === 'published' ? 'bg-success-bright' : 'bg-text-dim'}`}
                                        />
                                        <p className="font-mono text-[10px] leading-relaxed text-text-dim">
                                            {postStatus === 'published' ? (
                                                <>
                                                    <span className="text-success-bright font-medium">
                                                        Live on /w
                                                    </span>{' '}
                                                    — visible immediately after
                                                    you hit Publish.
                                                </>
                                            ) : (
                                                <>
                                                    Saved privately — only you
                                                    can see it. Publish when
                                                    ready.
                                                </>
                                            )}
                                        </p>
                                    </div>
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

                        {/* Organize */}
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

                        {/* Reference */}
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

                        {/* Summary — desktop rail */}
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
                                    onChange={(e) => {
                                        summaryEditedRef.current = true
                                        setSummary(e.target.value)
                                    }}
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
                                        Auto-filled from the first{' '}
                                        {SUMMARY_PREVIEW_LENGTH} characters
                                        until you edit. Keep it under the bar
                                        for clean cards.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Tiny help card — quiet, useful, on-brand */}
                        <div className="border border-dashed border-line bg-bg px-4 py-3">
                            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-dim">
                                Writing tips
                            </p>
                            <ul className="mt-2 space-y-1.5 font-mono text-[10px] leading-relaxed text-text-muted">
                                <li className="flex gap-1.5">
                                    <span className="text-accent">—</span>{' '}
                                    Select text before hitting a toolbar chip to
                                    wrap it.
                                </li>
                                <li className="flex gap-1.5">
                                    <span className="text-accent">—</span> Use{' '}
                                    <span className="text-text-mid">Focus</span>{' '}
                                    (⛶) for a quiet fullscreen.
                                </li>
                                <li className="flex gap-1.5">
                                    <span className="text-accent">—</span> Paste
                                    an image or use the upload button.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {error && (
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
                                Couldn&apos;t create post
                            </p>
                            <p className="mt-1 font-mono text-xs leading-relaxed text-text-main">
                                {error}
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
                            disabled={isLoading}
                            variant={
                                postStatus === 'published'
                                    ? 'primary'
                                    : 'secondary'
                            }
                        >
                            {isLoading
                                ? 'Creating…'
                                : postStatus === 'published'
                                  ? 'Publish post'
                                  : 'Save draft'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
