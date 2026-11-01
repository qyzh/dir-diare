'use client'

import { artPostsApi, uploadImageFile } from '@/lib/admin-api'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ArrowUpRight01Icon,
    Delete02Icon,
    HashIcon,
    Image01Icon,
    Link02Icon,
    Upload01Icon,
    ViewIcon,
} from '@hugeicons/core-free-icons'
import UKButton from '@/components/ui/ukbtn'
import { AUTHORIZED_USER } from '@/lib/constants'
import AdminShell from '../../_components/AdminShell'
import MarkdownEditor from '../../_components/MarkdownEditor'
import {
    readOnlyInputClassName,
    inputClassName,
    labelClassName,
} from '../../_components/formStyles'
import FormActionBar from '../../_components/ui/FormActionBar'
import { useToast } from '../../_components/ui/Toaster'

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
    const [image, setImage] = useState('')
    const [liveUrl, setLiveUrl] = useState('')
    const [repoUrl, setRepoUrl] = useState('')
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
    const summaryLen = summary.length

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)
        try {
            await artPostsApi.create({
                title,
                slug,
                tags: tags
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                content,
                summary,
                image,
                liveUrl,
                repoUrl,
                publishedAt: publishedAt || new Date().toISOString(),
            })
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
            setImage((await uploadImageFile(file)).url)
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
                @keyframes reveal-up {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes line-grow {
                    from { transform: scaleX(0); }
                    to { transform: scaleX(1); }
                }
            `}</style>

            {/* ── Editorial intro — empty, intentional whitespace ── */}
            <div
                className="mb-8 md:mb-10"
                style={{
                    animation: 'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) both',
                }}
            ></div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-6">
                    {/* LEFT — manuscript */}
                    <div
                        className="space-y-6"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.08s both',
                        }}
                    >
                        <section className="relative overflow-hidden">
                            <div className="space-y-7">
                                {/* Title — editorial, large serif */}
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

                                {/* Content */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <span className="hidden font-mono text-[9px] tracking-[0.08em] text-line md:inline">
                                            {wc} words · {content.length} chars
                                            · ~{readingTime} min
                                        </span>
                                    </div>
                                    <div className="overflow-hidden">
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

                        {/* Mobile-only: summary lives here for flow, hidden on lg where helpers handle it */}
                        <section className="lg:hidden">
                            <label
                                htmlFor="art-summary-mobile"
                                className={labelClassName}
                            >
                                Summary
                            </label>
                            <textarea
                                id="art-summary-mobile"
                                rows={4}
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                                className={`${inputClassName} resize-none`}
                                placeholder="Short description for cards and feeds…"
                            />
                            <div className="mt-2 flex items-center justify-between">
                                <p className="font-mono text-[9px] tracking-[0.08em] text-text-dim">
                                    Auto-filled from content until you edit.
                                </p>
                                <span
                                    className={`font-mono text-[10px] tabular-nums ${summaryLen > 100 ? 'text-danger' : 'text-text-dim'}`}
                                >
                                    {summaryLen} / 100
                                </span>
                            </div>
                        </section>
                    </div>

                    {/* Publishing / helpers */}
                    <div
                        className="space-y-4"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.14s both',
                        }}
                    >
                        {/* Cover image — bare section */}
                        <section>
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-text-dim">
                                    Cover image
                                </p>
                                <div className="mt-3">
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
                                                Upload or paste a URL — this is
                                                what people see first on /g.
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
                            </div>
                        </section>

                        {/* Meta — bare */}
                        <section>
                            <div className="space-y-4">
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
                                        value={AUTHORIZED_USER}
                                        readOnly
                                        className={readOnlyInputClassName}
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
                                    <label
                                        htmlFor="art-live-url"
                                        className={labelClassName}
                                    >
                                        Live site URL
                                    </label>
                                    <input
                                        id="art-live-url"
                                        type="url"
                                        value={liveUrl}
                                        onChange={(e) =>
                                            setLiveUrl(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="https://…"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="art-repo-url"
                                        className={labelClassName}
                                    >
                                        Source URL
                                    </label>
                                    <input
                                        id="art-repo-url"
                                        type="url"
                                        value={repoUrl}
                                        onChange={(e) =>
                                            setRepoUrl(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="https://github.com/…"
                                    />
                                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.06em] text-text-muted">
                                        Both optional. Each shows as a button on
                                        the project page.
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

                        {/* Summary — desktop rail */}
                        <section className="hidden lg:block">
                            <div>
                                <label
                                    htmlFor="art-summary"
                                    className={labelClassName}
                                >
                                    Summary
                                </label>
                                <textarea
                                    id="art-summary"
                                    rows={4}
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    className={`${inputClassName} resize-none`}
                                    placeholder="Short description for cards and feeds…"
                                />
                                <div className="mt-2.5">
                                    <div className="h-1 w-full overflow-hidden bg-bg">
                                        <div
                                            className={`h-full transition-all duration-300 ${summaryLen > 100 ? 'bg-danger' : summaryLen > 85 ? 'bg-warning' : 'bg-accent'}`}
                                            style={{
                                                width: `${Math.min(100, (summaryLen / 100) * 100)}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="mt-2 font-mono text-[9px] leading-relaxed tracking-[0.06em] text-text-dim">
                                        Auto-filled from content. Keep it under
                                        the bar for clean cards.
                                    </p>
                                </div>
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

                        {/* Tiny help card — quiet, useful, on-brand */}
                        <div className="border border-dashed border-line bg-bg px-4 py-3">
                            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-dim">
                                Artwork tips
                            </p>
                            <ul className="mt-2 space-y-1.5 font-mono text-[10px] leading-relaxed text-text-muted">
                                <li className="flex gap-1.5">
                                    <span className="text-accent">—</span> Cover
                                    image is what appears first on /g.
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
