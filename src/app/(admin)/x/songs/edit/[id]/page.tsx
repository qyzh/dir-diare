'use client'

import { useState, useEffect, use, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import FormActionBar from '../../../_components/ui/FormActionBar'
import ConfirmDialog from '../../../_components/ui/ConfirmDialog'
import { useToast } from '../../../_components/ui/Toaster'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Calendar01Icon,
    Delete02Icon,
    DiscIcon,
    Image01Icon,
    Link02Icon,
    Mic01Icon,
    MusicNote02Icon,
    QuoteUpIcon,
    SparklesIcon,
    Upload01Icon,
    ViewIcon,
} from '@hugeicons/core-free-icons'

function formatGroupDate(iso: string) {
    try {
        const d = new Date(iso)
        if (Number.isNaN(d.getTime())) return iso
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        })
    } catch {
        return iso
    }
}

export default function EditSongPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [title, setTitle] = useState('')
    const [singer, setSinger] = useState('')
    const [lyric, setLyric] = useState('')
    const [cover, setCover] = useState('')
    const [date, setDate] = useState('')
    const [uploading, setUploading] = useState(false)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [titleFocused, setTitleFocused] = useState(false)

    useEffect(() => {
        if (id) {
            fetch(`/api/songs/${id}`)
                .then((r) => {
                    if (!r.ok) throw new Error('Failed to fetch')
                    return r.json()
                })
                .then((d) => {
                    setTitle(d.title)
                    setSinger(d.singer)
                    setLyric(d.lyric || '')
                    setCover(d.cover || '')
                    setDate(d.date)
                    setLoading(false)
                })
                .catch((err) => {
                    setError(err.message)
                    setLoading(false)
                })
        }
    }, [id])

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await fetch('/api/images', {
                method: 'POST',
                body: formData,
            })
            if (!res.ok) throw new Error('Image upload failed')
            const data = await res.json()
            setCover(data.url)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error')
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch(`/api/songs/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, singer, lyric, cover, date }),
            })
            if (!res.ok) throw new Error('Failed to update song')
            toast('success', `“${title || 'Song'}” updated`)
            router.push('/x/songs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async () => {
        setIsDeleting(true)
        try {
            const res = await fetch(`/api/songs/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Failed to delete song')
            toast('success', `“${title || 'Song'}” deleted`)
            router.push('/x/songs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setIsDeleting(false)
            setShowDeleteConfirm(false)
        }
    }

    const groupLabel = useMemo(
        () => formatGroupDate(date || new Date().toISOString()),
        [date]
    )
    const hasCover = /^https?:\/\//i.test(cover)

    if (loading) {
        return (
            <AdminShell title="Edit Song" backHref="/x/songs" backLabel="Songs">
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
                        Loading song…
                    </p>
                </div>
                <style>{`@keyframes pulse { 0%,100%{opacity:0.2;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }`}</style>
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit Song" backHref="/x/songs" backLabel="Songs">
            <style>{`
                @keyframes reveal-up { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
                @keyframes line-grow { from { transform:scaleX(0) } to { transform:scaleX(1) } }
                @keyframes spin-slow { from { transform:rotate(0) } to { transform:rotate(360deg) } }
            `}</style>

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
                                — Refine / Listen
                            </span>
                        </div>
                        <h2 className="max-w-[20ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[34px]">
                            Tune the
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                memory.
                            </span>
                        </h2>
                        <p className="mt-3 max-w-[46ch] font-mono text-[11px] leading-relaxed text-text-dim">
                            Update the title, the voice, or that one line — the
                            record stays grouped on{' '}
                            <span className="text-text-mid">/m</span> by date.
                        </p>
                    </div>
                    <div className="hidden shrink-0 md:block">
                        <div className="min-w-[184px] border border-line bg-bg-card p-4">
                            <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-text-dim">
                                Live meta
                            </p>
                            <div className="mt-3 grid grid-cols-3 gap-3">
                                <div>
                                    <p
                                        className={`font-mono text-[12px] leading-none tracking-[-0.02em] tabular-nums ${title && singer ? 'text-success-bright' : 'text-text-dim'}`}
                                    >
                                        {title && singer ? 'Ready' : '—'}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Identity
                                    </p>
                                </div>
                                <div className="border-l border-line pl-3">
                                    <p
                                        className={`font-mono text-[12px] leading-none tracking-[-0.02em] tabular-nums ${hasCover ? 'text-success-bright' : 'text-text-dim'}`}
                                    >
                                        {hasCover ? 'Has cover' : 'No cover'}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Visual
                                    </p>
                                </div>
                                <div className="border-l border-line pl-3">
                                    <p className="font-mono text-[10px] leading-none tracking-[-0.02em] text-text-bright tabular-nums">
                                        {lyric.length}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Lyric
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
                            <p className="mt-2 font-mono text-[9px] tracking-[0.08em] text-text-muted">
                                Preview lives below — updates as you type.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <section
                    className="relative overflow-hidden border border-line bg-bg-card"
                    style={{
                        animation:
                            'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.08s both',
                    }}
                >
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
                                    icon={MusicNote02Icon}
                                    size={12}
                                />
                            </span>
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                    01 — The record
                                </p>
                                <p className="font-serif text-[12px] leading-none tracking-[-0.01em] text-text-mid">
                                    Song & feeling
                                </p>
                            </div>
                        </div>
                        <div className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.08em] text-line md:flex">
                            <span className="h-px w-6 bg-line" aria-hidden /> /m
                            · songs
                        </div>
                    </div>
                    <div className="space-y-6 p-5 md:p-6">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <div className="mb-2 flex items-baseline justify-between gap-3">
                                    <label
                                        htmlFor="song-title"
                                        className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim"
                                    >
                                        Title{' '}
                                        <span className="text-danger">*</span>
                                    </label>
                                    <span className="font-mono text-[9px] tracking-[0.08em] text-line tabular-nums">
                                        {title.length}
                                    </span>
                                </div>
                                <div className="relative">
                                    <input
                                        id="song-title"
                                        className="w-full border-0 border-b bg-transparent px-0 pb-3 pt-1 font-serif text-[22px] leading-[0.95] tracking-[-0.03em] text-text-bright caret-accent placeholder:text-text-muted/35 focus:outline-none md:text-[26px]"
                                        value={title}
                                        onChange={(e) =>
                                            setTitle(e.target.value)
                                        }
                                        onFocus={() => setTitleFocused(true)}
                                        onBlur={() => setTitleFocused(false)}
                                        required
                                        placeholder="Song title"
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
                            </div>
                            <div>
                                <label className={labelClassName}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <HugeiconsIcon
                                            icon={Mic01Icon}
                                            size={11}
                                        />{' '}
                                        Singer{' '}
                                        <span className="text-danger">*</span>
                                    </span>
                                </label>
                                <input
                                    className={inputClassName}
                                    value={singer}
                                    onChange={(e) => setSinger(e.target.value)}
                                    required
                                    placeholder="Artist"
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClassName}>
                                <span className="inline-flex items-center gap-1.5">
                                    <HugeiconsIcon
                                        icon={QuoteUpIcon}
                                        size={11}
                                    />{' '}
                                    Lyric that hit you
                                </span>
                            </label>
                            <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-2.5 font-serif text-[18px] leading-none text-accent/20">
                                    “
                                </span>
                                <textarea
                                    className="w-full border border-line bg-bg px-4 py-3 pl-7 font-body text-[14px] italic leading-[1.7] text-text-main caret-accent outline-none placeholder:text-text-muted/40 placeholder:italic focus:border-accent focus:ring-1 focus:ring-accent/30 md:text-[15px]"
                                    rows={3}
                                    value={lyric}
                                    onChange={(e) => setLyric(e.target.value)}
                                    placeholder="A line that hit you different…"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.2fr_0.8fr]">
                            <div>
                                <label className={labelClassName}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <HugeiconsIcon
                                            icon={Link02Icon}
                                            size={11}
                                        />{' '}
                                        Cover URL / Upload
                                    </span>
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        className={inputClassName + ' flex-1'}
                                        value={cover}
                                        onChange={(e) =>
                                            setCover(e.target.value)
                                        }
                                        placeholder="Paste image URL or upload"
                                    />
                                    <UKButton
                                        type="button"
                                        variant="secondary"
                                        disabled={uploading}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        className="shrink-0 gap-1.5"
                                    >
                                        <HugeiconsIcon
                                            icon={Upload01Icon}
                                            size={12}
                                        />
                                        {uploading ? 'Uploading…' : 'Upload'}
                                    </UKButton>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleUpload}
                                />
                                {cover && (
                                    <button
                                        type="button"
                                        onClick={() => setCover('')}
                                        className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.06em] text-text-muted transition-colors hover:text-danger"
                                    >
                                        <HugeiconsIcon
                                            icon={Delete02Icon}
                                            size={11}
                                        />{' '}
                                        Clear cover
                                    </button>
                                )}
                            </div>
                            <div>
                                <label className={labelClassName}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <HugeiconsIcon
                                            icon={Calendar01Icon}
                                            size={11}
                                        />{' '}
                                        Date
                                    </span>
                                </label>
                                <input
                                    className={inputClassName}
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    placeholder="2026-08-08T10:00:00.000Z"
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-3 border border-dashed border-line bg-bg px-3 py-3">
                            {hasCover ? (
                                <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={cover}
                                        alt="cover preview"
                                        className="h-14 w-14 shrink-0 rounded object-cover"
                                    />
                                    <div className="min-w-0">
                                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-success-bright">
                                            Cover ready
                                        </p>
                                        <p className="truncate font-mono text-[10px] tracking-[0.04em] text-text-muted">
                                            {cover}
                                        </p>
                                    </div>
                                    <HugeiconsIcon
                                        icon={DiscIcon}
                                        size={16}
                                        className="ml-auto shrink-0 text-line"
                                    />
                                </>
                            ) : (
                                <>
                                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-dashed border-line bg-bg-card text-line">
                                        <HugeiconsIcon
                                            icon={Image01Icon}
                                            size={16}
                                        />
                                    </span>
                                    <div>
                                        <p className="font-mono text-[10px] tracking-[0.08em] text-text-dim">
                                            No cover yet
                                        </p>
                                        <p className="font-mono text-[9px] tracking-[0.06em] text-text-muted">
                                            Paste a URL or upload — 1:1 square
                                            looks best.
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </section>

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
                                Couldn&apos;t save song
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
                            'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.12s both',
                    }}
                >
                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/songs')}
                            className="font-mono text-sm tracking-[0.06em] text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={submitting || isDeleting}
                            className="font-mono text-sm text-danger hover:text-danger transition-colors disabled:opacity-60"
                        >
                            Delete
                        </button>
                        <UKButton
                            type="submit"
                            disabled={submitting || isDeleting}
                        >
                            {submitting ? 'Saving…' : 'Save Changes'}
                        </UKButton>
                    </FormActionBar>
                    <ConfirmDialog
                        open={showDeleteConfirm}
                        loading={isDeleting}
                        title="Delete this song?"
                        description={`“${title || 'Song'} — ${singer || ''}” will be permanently removed.`}
                        onConfirm={handleDelete}
                        onCancel={() => setShowDeleteConfirm(false)}
                    />
                </div>
            </form>

            <section
                className="mt-8 overflow-hidden border border-line bg-bg-card"
                aria-live="polite"
                style={{
                    animation:
                        'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.16s both',
                }}
            >
                <div className="flex items-center justify-between gap-4 border-b border-line bg-bg px-5 py-3">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-dim">
                            <HugeiconsIcon icon={ViewIcon} size={12} />
                        </span>
                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                            Preview — how it appears on /m
                        </p>
                    </div>
                    <span className="hidden font-mono text-[9px] tracking-[0.08em] text-line md:inline">
                        live
                    </span>
                </div>
                <div className="bg-bg px-5 py-6 md:px-8 md:py-8">
                    <section className="scroll-mt-24 border-b border-dashed border-neutral-700 pb-6">
                        <time className="font-mono text-sm text-neutral-500">
                            {groupLabel}
                        </time>
                        <div className="mt-3 flex flex-col gap-4">
                            {title.trim() || singer.trim() ? (
                                <article className="flex gap-4">
                                    {hasCover ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={cover}
                                            alt=""
                                            width={80}
                                            height={80}
                                            className="h-20 w-20 shrink-0 rounded object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded border border-dashed border-line bg-bg-card text-line">
                                            <HugeiconsIcon
                                                icon={DiscIcon}
                                                size={20}
                                            />
                                        </span>
                                    )}
                                    <div className="min-w-0">
                                        <p className="font-serif text-lg text-text-main">
                                            {title.trim() || (
                                                <span className="text-text-muted">
                                                    Untitled
                                                </span>
                                            )}
                                            {(title.trim() || singer.trim()) &&
                                                ' — '}
                                            {singer.trim() || (
                                                <span className="text-text-muted">
                                                    Unknown artist
                                                </span>
                                            )}
                                        </p>
                                        {lyric.trim() ? (
                                            <p className="mt-1 text-sm italic text-neutral-400">
                                                “{lyric.trim()}”
                                            </p>
                                        ) : (
                                            <p className="mt-1 font-mono text-[11px] tracking-[0.06em] text-text-muted">
                                                No lyric yet.
                                            </p>
                                        )}
                                    </div>
                                </article>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-10 text-center">
                                    <span className="flex h-10 w-10 items-center justify-center border border-dashed border-line bg-bg-card text-line">
                                        <HugeiconsIcon
                                            icon={MusicNote02Icon}
                                            size={16}
                                        />
                                    </span>
                                    <p className="mt-3 font-mono text-[11px] text-text-dim">
                                        Nothing to preview yet
                                    </p>
                                    <p className="mt-1 max-w-[28ch] font-mono text-[10px] leading-relaxed text-text-muted">
                                        Fill title & singer — the /m card builds
                                        as you type.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
                <div className="border-t border-dashed border-line bg-bg-card px-5 py-2.5">
                    <p className="font-mono text-[9px] tracking-[0.06em] text-text-muted">
                        Style matches{' '}
                        <span className="text-text-mid">/m · Songs</span>{' '}
                        exactly.
                    </p>
                </div>
            </section>
        </AdminShell>
    )
}
