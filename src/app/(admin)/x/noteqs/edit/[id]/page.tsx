'use client'

import { useState, useEffect, use, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import FormActionBar from '../../../_components/ui/FormActionBar'
import ConfirmDialog from '../../../_components/ui/ConfirmDialog'
import { useToast } from '../../../_components/ui/Toaster'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    BookOpen01Icon,
    Calendar01Icon,
    Clock01Icon,
    PenTool01Icon,
    QuoteUpIcon,
    SparklesIcon,
    UserIcon,
    ViewIcon,
} from '@hugeicons/core-free-icons'

const isExternalUrl = (value: string | undefined): value is string =>
    /^https?:\/\//i.test(value ?? '')
function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

export default function EditNoteQPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const [date, setDate] = useState('')
    const [note, setNote] = useState('')
    const [author, setAuthor] = useState('')
    const [source, setSource] = useState('')
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [noteFocused, setNoteFocused] = useState(false)

    useEffect(() => {
        if (id) {
            fetch(`/api/noteqs/${id}`)
                .then((r) => {
                    if (!r.ok) throw new Error('Failed to fetch')
                    return r.json()
                })
                .then((d) => {
                    setDate(d.date)
                    setNote(d.note)
                    setAuthor(d.author || '')
                    setSource(d.source || '')
                    setLoading(false)
                })
                .catch((err) => {
                    setError(err.message)
                    setLoading(false)
                })
        }
    }, [id])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch(`/api/noteqs/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date, note, author, source }),
            })
            if (!res.ok) throw new Error('Failed to update note')
            toast('success', 'Note updated')
            router.push('/x/noteqs')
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
            const res = await fetch(`/api/noteqs/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Failed to delete note')
            toast('success', '“Note” deleted')
            router.push('/x/noteqs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setIsDeleting(false)
            setShowDeleteConfirm(false)
        }
    }

    const wc = wordCount(note)
    const attribution = useMemo(
        () => [author.trim(), source.trim()].filter(Boolean),
        [author, source]
    )

    if (loading) {
        return (
            <AdminShell
                title="Edit Note"
                backHref="/x/noteqs"
                backLabel="Notes"
            >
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
                        Loading note…
                    </p>
                </div>
                <style>{`@keyframes pulse { 0%,100%{opacity:0.2;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }`}</style>
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit Note" backHref="/x/noteqs" backLabel="Notes">
            <style>{`
                @keyframes reveal-up { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
                @keyframes line-grow { from { transform:scaleX(0) } to { transform:scaleX(1) } }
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
                                — Refine / Gather
                            </span>
                        </div>
                        <h2 className="max-w-[20ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[34px]">
                            Edit the line
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                that stayed.
                            </span>
                        </h2>
                        <p className="mt-3 flex items-center gap-2 font-mono text-[11px] leading-relaxed text-text-dim">
                            <span className="inline-flex items-center gap-1.5 border border-line bg-bg-card px-2 py-1 text-[10px] tracking-[0.08em] text-text-mid">
                                <HugeiconsIcon icon={Clock01Icon} size={11} />
                                {date
                                    ? new Date(date).toLocaleDateString()
                                    : '—'}
                            </span>
                            <span className="hidden text-line md:inline">
                                —
                            </span>{' '}
                            Keep it true to the source.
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
                                        {note.length}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Chars
                                    </p>
                                </div>
                                <div className="border-l border-line pl-3">
                                    <p
                                        className={`font-mono text-[10px] leading-none tracking-[0.12em] uppercase ${attribution.length ? 'text-success-bright' : 'text-text-dim'}`}
                                    >
                                        {attribution.length ? 'Cited' : '—'}
                                    </p>
                                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-text-dim">
                                        Attribution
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
                                {wc === 0
                                    ? 'Start typing — preview lives below.'
                                    : 'Preview updates as you type.'}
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
                                <HugeiconsIcon icon={QuoteUpIcon} size={12} />
                            </span>
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                    01 — The line
                                </p>
                                <p className="font-serif text-[12px] leading-none tracking-[-0.01em] text-text-mid">
                                    QuoteUpIcon & attribution
                                </p>
                            </div>
                        </div>
                        <div className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.08em] text-line md:flex">
                            <span className="h-px w-6 bg-line" aria-hidden /> /n
                            · quotes
                        </div>
                    </div>
                    <div className="space-y-6 p-5 md:p-6">
                        <div>
                            <div className="mb-2 flex items-baseline justify-between gap-3">
                                <label
                                    htmlFor="note-content"
                                    className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim"
                                >
                                    Note Content{' '}
                                    <span className="text-danger">*</span>
                                </label>
                                <span className="font-mono text-[9px] tracking-[0.08em] text-line tabular-nums">
                                    {wc} words · {note.length} chars
                                </span>
                            </div>
                            <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-3 font-serif text-[28px] leading-none text-accent/15">
                                    “
                                </span>
                                <textarea
                                    id="note-content"
                                    className="w-full border border-line bg-bg px-4 py-4 pl-8 font-body text-[15px] leading-[1.85] text-text-main caret-accent outline-none placeholder:text-text-muted/40 focus:border-accent focus:ring-1 focus:ring-accent/30 md:text-[16px]"
                                    rows={6}
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    onFocus={() => setNoteFocused(true)}
                                    onBlur={() => setNoteFocused(false)}
                                    required
                                    style={{
                                        boxShadow: noteFocused
                                            ? '0 0 0 1px var(--color-accent)'
                                            : undefined,
                                        transition:
                                            'border-color 180ms cubic-bezier(0.16,1,0.3,1), box-shadow 180ms cubic-bezier(0.16,1,0.3,1)',
                                    }}
                                />
                            </div>
                            <p className="mt-2 flex items-center gap-1.5 font-mono text-[10px] leading-relaxed text-text-dim">
                                <HugeiconsIcon
                                    icon={PenTool01Icon}
                                    size={11}
                                    className="shrink-0 text-text-muted"
                                />
                                Keep the original phrasing.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <label className={labelClassName}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <HugeiconsIcon
                                            icon={UserIcon}
                                            size={11}
                                        />{' '}
                                        Author
                                    </span>
                                </label>
                                <input
                                    className={inputClassName}
                                    value={author}
                                    onChange={(e) => setAuthor(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className={labelClassName}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <HugeiconsIcon
                                            icon={BookOpen01Icon}
                                            size={11}
                                        />{' '}
                                        Source
                                    </span>
                                </label>
                                <input
                                    className={inputClassName}
                                    value={source}
                                    onChange={(e) => setSource(e.target.value)}
                                    placeholder="e.g. The Stranger or https://…"
                                />
                                {source && isExternalUrl(source) && (
                                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.06em] text-success-bright">
                                        ↗ Will render as a link in the preview.
                                    </p>
                                )}
                            </div>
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
                                required
                            />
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
                                Couldn&apos;t save note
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
                            onClick={() => router.push('/x/noteqs')}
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
                        title="Delete this note?"
                        description={`“${note.slice(0, 60) || 'Note'}…” will be permanently removed.`}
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
                            Preview — how it appears on /n
                        </p>
                    </div>
                    <span className="hidden font-mono text-[9px] tracking-[0.08em] text-line md:inline">
                        live
                    </span>
                </div>
                <div className="bg-bg px-5 py-6 md:px-8 md:py-8">
                    {note.trim() ? (
                        <article className="border-b border-dashed border-neutral-700 pb-4">
                            <p className="font-body text-[15px] leading-relaxed text-text-main md:text-[16px]">
                                {note}
                            </p>
                            {attribution.length > 0 && (
                                <p className="mt-2 font-mono text-sm text-neutral-500">
                                    {attribution.map((part, idx) => (
                                        <span key={`${part}-${idx}`}>
                                            {idx !== 0 && ' — '}
                                            {isExternalUrl(part) ? (
                                                <a
                                                    href={part}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="underline-offset-2 hover:text-accent hover:underline"
                                                >
                                                    {part}
                                                </a>
                                            ) : (
                                                part
                                            )}
                                        </span>
                                    ))}
                                </p>
                            )}
                        </article>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                            <span className="flex h-10 w-10 items-center justify-center border border-dashed border-line bg-bg-card text-line">
                                <HugeiconsIcon icon={QuoteUpIcon} size={16} />
                            </span>
                            <p className="mt-3 font-mono text-[11px] text-text-dim">
                                Nothing to preview yet
                            </p>
                            <p className="mt-1 max-w-[28ch] font-mono text-[10px] leading-relaxed text-text-muted">
                                Start typing the quote — attribution appears as
                                you fill author & source.
                            </p>
                        </div>
                    )}
                </div>
                <div className="border-t border-dashed border-line bg-bg-card px-5 py-2.5">
                    <p className="font-mono text-[9px] tracking-[0.06em] text-text-muted">
                        Style matches{' '}
                        <span className="text-text-mid">/n · Quotes</span>{' '}
                        exactly.
                    </p>
                </div>
            </section>
        </AdminShell>
    )
}
