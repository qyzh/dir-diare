'use client'

import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../_components/AdminShell'
import MarkdownEditor from '../../_components/MarkdownEditor'
import UKButton from '@/components/ui/ukbtn'
import { AUTHORIZED_USER } from '@/lib/constants'
import { inputClassName, labelClassName } from '../../_components/formStyles'
import FormActionBar from '../../_components/ui/FormActionBar'
import { useToast } from '../../_components/ui/Toaster'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    AlignLeftIcon,
    ArrowUpRight01Icon,
    Delete02Icon,
    HashIcon,
    Image01Icon,
    Layers01Icon,
    Link02Icon,
    PenTool01Icon,
    SparklesIcon,
    Upload01Icon,
    ViewIcon,
} from '@hugeicons/core-free-icons'

function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

function slugify(input: string) {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64)
}

export default function CreateArtPostPage() {
    const [title, setTitle] = useState('')
    const [slug, setSlug] = useState('')
    const [tags, setTags] = useState('')
    const [content, setContent] = useState('')
    const [summary, setSummary] = useState('')
    const [author, setAuthor] = useState(AUTHORIZED_USER)
    const [image, setImage] = useState('')
    const [publishedAt, setPublishedAt] = useState('')
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [imageUploadError, setImageUploadError] = useState<string | null>(
        null
    )
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [titleFocused, setTitleFocused] = useState(false)
    const [slugEdited, setSlugEdited] = useState(false)
    const imageFileInputRef = useRef<HTMLInputElement | null>(null)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        setSummary(content.substring(0, 100))
    }, [content])

    useEffect(() => {
        if (!slugEdited && title) setSlug(slugify(title))
    }, [title, slugEdited])

    const wc = wordCount(content)
    const readingTime = Math.max(1, Math.ceil(wc / 200))

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)
        try {
            const response = await fetch('/api/artposts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    slug,
                    tags: tags
                        .split(',')
                        .map((tag) => tag.trim())
                        .filter(Boolean),
                    content,
                    summary,
                    author,
                    image,
                    publishedAt: publishedAt || new Date().toISOString(),
                }),
            })
            if (!response.ok) throw new Error('Failed to create art post')
            toast('success', `“${title || 'Art post'}” created`)
            router.push('/x/artposts')
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'An unknown error occurred'
            setError(message)
            toast('danger', message)
        } finally {
            setIsLoading(false)
        }
    }

    const uploadImage = async (file: File) => {
        setIsUploadingImage(true)
        setImageUploadError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const response = await fetch('/api/images', {
                method: 'POST',
                body: formData,
            })
            const payload = await response.json()
            if (!response.ok)
                throw new Error(payload?.error || 'Failed to upload image')
            setImage(payload.url)
        } catch (err) {
            setImageUploadError(
                err instanceof Error ? err.message : 'An unknown error occurred'
            )
        } finally {
            setIsUploadingImage(false)
            if (imageFileInputRef.current) imageFileInputRef.current.value = ''
        }
    }

    const handleImageFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0]
        if (!selectedFile) return
        uploadImage(selectedFile)
    }

    return (
        <AdminShell
            title="Create New Art Post"
            backHref="/x/artposts"
            backLabel="Art"
        >
            <style>{`
                @keyframes reveal-up { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
                @keyframes line-grow { from { transform:scaleX(0) } to { transform:scaleX(1) } }
            `}</style>

            {/* Editorial intro */}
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
                                New artwork
                            </span>
                            <span
                                className="hidden h-px w-8 bg-line md:block"
                                aria-hidden
                            />
                            <span className="font-mono text-[9px] tracking-[0.14em] text-text-dim uppercase">
                                — 02 / Visual
                            </span>
                        </div>
                        <h2 className="max-w-[20ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[34px]">
                            Make the image
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                speak first.
                            </span>
                        </h2>
                        <p className="mt-3 max-w-[46ch] font-mono text-[11px] leading-relaxed text-text-dim">
                            Art posts are image-led. Set the visual, then let
                            the writing do the quiet work underneath — shown on{' '}
                            <span className="text-text-mid">/g</span> and feeds.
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
                                    <p className="font-mono text-[10px] leading-none tracking-[0.12em] uppercase text-text-dim">
                                        {image ? 'Has image' : 'No image'}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Visual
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
                                    className={`h-1.5 w-1.5 rounded-full ${image ? 'bg-success-bright' : 'bg-text-dim'}`}
                                />
                                {image
                                    ? 'Cover ready'
                                    : 'Add a cover to complete the piece'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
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
                                            01 — Artwork
                                        </p>
                                        <p className="font-serif text-[12px] leading-none tracking-[-0.01em] text-text-mid">
                                            Title & description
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
                                            htmlFor="art-title"
                                            className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim"
                                        >
                                            Title{' '}
                                            <span className="text-danger">
                                                *
                                            </span>
                                        </label>
                                        <span className="font-mono text-[9px] tracking-[0.08em] text-line tabular-nums">
                                            {title.length} chars
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <input
                                            id="art-title"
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
                                            placeholder="Untitled piece…"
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
                                        Also generates the slug if you leave it
                                        empty.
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
                                            placeholder="Describe the artwork… What is it about, how was it made, what does it hold?"
                                        />
                                    </div>
                                    <p className="mt-2 font-mono text-[9px] tracking-[0.06em] text-text-muted md:hidden">
                                        {wc} words · ~{readingTime} min read
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Summary mobile */}
                        <section className="border border-line bg-bg-card p-5 lg:hidden">
                            <div className="mb-3 flex items-center gap-2">
                                <HugeiconsIcon
                                    icon={AlignLeftIcon}
                                    size={12}
                                    className="text-text-dim"
                                />
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                    Summary
                                </p>
                            </div>
                            <label className={labelClassName}>Summary</label>
                            <textarea
                                rows={4}
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                                className={`${inputClassName} resize-none`}
                                placeholder="Short description for cards and feeds…"
                            />
                            <p className="mt-2 font-mono text-[9px] tracking-[0.08em] text-text-dim">
                                Auto-filled from content until you edit.
                            </p>
                        </section>
                    </div>

                    {/* RIGHT — publishing rail */}
                    <div
                        className="space-y-4 lg:sticky lg:top-[76px]"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.14s both',
                        }}
                    >
                        {/* Image — the signature moment for art */}
                        <section className="relative overflow-hidden border border-line bg-bg-card">
                            <span
                                className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r border-t border-accent/15"
                                aria-hidden
                            />
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                        <HugeiconsIcon
                                            icon={Image01Icon}
                                            size={12}
                                        />
                                    </span>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                        Cover image
                                    </p>
                                    {image && (
                                        <span className="ml-auto inline-flex items-center gap-1 border border-success-line bg-success-bg px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-success-bright">
                                            Ready
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="p-5">
                                {/* Preview */}
                                {image ? (
                                    <div className="group relative overflow-hidden border border-line bg-bg">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={image}
                                            alt="Art preview"
                                            className="h-[220px] w-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                                        <div className="absolute bottom-0 flex w-full items-center justify-between gap-2 p-3">
                                            <span className="inline-flex items-center gap-1.5 bg-bg-card/90 px-2 py-1 font-mono text-[9px] tracking-[0.08em] text-text-dim backdrop-blur">
                                                <HugeiconsIcon
                                                    icon={ViewIcon}
                                                    size={11}
                                                />{' '}
                                                Preview
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setImage('')}
                                                className="inline-flex h-7 w-7 items-center justify-center border border-line bg-bg-card/90 text-text-dim backdrop-blur transition-colors hover:border-danger-line hover:text-danger"
                                                aria-label="Remove image"
                                            >
                                                <HugeiconsIcon
                                                    icon={Delete02Icon}
                                                    size={12}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center border border-dashed border-line bg-bg px-4 py-10 text-center">
                                        <span className="flex h-10 w-10 items-center justify-center border border-line bg-bg-card text-line">
                                            <HugeiconsIcon
                                                icon={Image01Icon}
                                                size={16}
                                            />
                                        </span>
                                        <p className="mt-3 font-mono text-[11px] text-text-dim">
                                            No cover yet
                                        </p>
                                        <p className="mt-1 max-w-[22ch] font-mono text-[10px] leading-relaxed text-text-muted">
                                            Upload or paste a URL — this is what
                                            people see first on /g.
                                        </p>
                                    </div>
                                )}

                                <div className="mt-4 space-y-3">
                                    <div>
                                        <label className={labelClassName}>
                                            <span className="inline-flex items-center gap-1.5">
                                                <HugeiconsIcon
                                                    icon={Link02Icon}
                                                    size={11}
                                                />{' '}
                                                Image URL
                                            </span>
                                        </label>
                                        <input
                                            type="text"
                                            value={image}
                                            onChange={(e) =>
                                                setImage(e.target.value)
                                            }
                                            className={inputClassName}
                                            placeholder="/images/art/… or https://…"
                                        />
                                    </div>
                                    <input
                                        ref={imageFileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        onChange={handleImageFileChange}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            imageFileInputRef.current?.click()
                                        }
                                        disabled={isUploadingImage}
                                        className="inline-flex w-full items-center justify-center gap-2 border border-line bg-bg px-3 py-2 font-mono text-[11px] tracking-[0.08em] text-text-mid transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
                                    >
                                        <HugeiconsIcon
                                            icon={Upload01Icon}
                                            size={12}
                                        />
                                        {isUploadingImage
                                            ? 'Uploading…'
                                            : 'Upload image to MongoDB'}
                                    </button>
                                    {imageUploadError && (
                                        <p className="font-mono text-[11px] text-danger">
                                            {imageUploadError}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* Meta */}
                        <section className="border border-line bg-bg-card">
                            <div className="border-b border-line bg-bg px-5 py-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                                        <HugeiconsIcon
                                            icon={Layers01Icon}
                                            size={12}
                                        />
                                    </span>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                        Meta
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-4 p-5">
                                <div>
                                    <label className={labelClassName}>
                                        Slug{' '}
                                        <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={slug}
                                        onChange={(e) => {
                                            setSlugEdited(true)
                                            setSlug(e.target.value)
                                        }}
                                        className={inputClassName}
                                        required
                                        placeholder="art-slug"
                                    />
                                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.06em] text-text-muted">
                                        Auto from title — edit to customise.
                                    </p>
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
                                        placeholder={AUTHORIZED_USER}
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Tags
                                    </label>
                                    <input
                                        type="text"
                                        value={tags}
                                        onChange={(e) =>
                                            setTags(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="digital, ink, archive…"
                                    />
                                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.06em] text-text-muted">
                                        Comma separated.
                                    </p>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Published At
                                    </label>
                                    <input
                                        type="text"
                                        value={publishedAt}
                                        onChange={(e) =>
                                            setPublishedAt(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="YYYY-MM-DDTHH:MM:SSZ — blank = now"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* Summary desktop */}
                        <section className="hidden border border-line bg-bg-card lg:block">
                            <div className="border-b border-line bg-bg px-5 py-3">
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
                                    <span className="ml-auto font-mono text-[10px] tabular-nums text-text-dim">
                                        {summary.length}/100
                                    </span>
                                </div>
                            </div>
                            <div className="p-5">
                                <label className={labelClassName}>
                                    Preview copy
                                </label>
                                <textarea
                                    rows={4}
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    className={`${inputClassName} resize-none`}
                                    placeholder="Short description for cards and feeds…"
                                />
                                <div className="mt-2.5 h-1 w-full overflow-hidden bg-bg">
                                    <div
                                        className={`h-full transition-all duration-300 ${summary.length > 100 ? 'bg-danger' : summary.length > 85 ? 'bg-warning' : 'bg-accent'}`}
                                        style={{
                                            width: `${Math.min(100, (summary.length / 100) * 100)}%`,
                                        }}
                                    />
                                </div>
                                <p className="mt-2 font-mono text-[9px] leading-relaxed tracking-[0.06em] text-text-dim">
                                    Auto-filled from content. Keep it under the
                                    bar for clean cards.
                                </p>
                            </div>
                        </section>

                        <div className="hidden border-t border-dashed border-line pt-4 lg:block">
                            <div className="flex items-center justify-between">
                                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-text-dim">
                                    Artwork stats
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
                                    { k: 'Chars', v: String(content.length) },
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
                                Couldn&apos;t create art post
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
                            onClick={() => router.push('/x/artposts')}
                            className="font-mono text-sm tracking-[0.06em] text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton type="submit" disabled={isLoading}>
                            {isLoading ? 'Creating…' : 'Create Art Post'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
