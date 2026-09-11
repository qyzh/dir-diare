'use client'

import { useState, useEffect, use, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { HashIcon, Tag01Icon } from '@hugeicons/core-free-icons'
import { HUGEICONS_MAP } from '@/lib/icon-registry'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import IconPicker from '../../../_components/IconPicker'
import FormActionBar from '../../../_components/ui/FormActionBar'
import { useToast } from '../../../_components/ui/Toaster'
import type { Tag } from '@/lib/tags'

function slugify(input: string) {
    return input
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 64)
}

export default function EditTagPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const [name, setName] = useState('')
    const [slug, setSlug] = useState('')
    const [description, setDescription] = useState('')
    const [icon, setIcon] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [touched, setTouched] = useState(false)
    const nameRef = useRef<HTMLInputElement>(null)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        fetch('/api/tags')
            .then((r) => r.json())
            .then((tags: Tag[]) => {
                const tag = tags.find((t) => t._id === id)
                if (tag) {
                    setName(tag.name)
                    setSlug(tag.slug)
                    setDescription(tag.description ?? '')
                    setIcon(tag.icon ?? '')
                } else {
                    setError('Tag not found')
                }
                setIsLoading(false)
            })
            .catch(() => {
                setError('Failed to load tag')
                setIsLoading(false)
            })
    }, [id])

    const previewSlug = useMemo(() => slugify(name), [name])
    const IconComp = icon ? HUGEICONS_MAP[icon] : null
    const showNameError = touched && !name.trim()
    const slugChanged = previewSlug !== slug && !!previewSlug

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) {
            setTouched(true)
            setSubmitError('Tag name is required.')
            nameRef.current?.focus()
            return
        }
        setIsSubmitting(true)
        setSubmitError(null)
        try {
            const res = await fetch(`/api/tags/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim(),
                    icon,
                }),
            })
            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || 'Failed to update tag')
            }
            toast('success', `“${name.trim() || 'Tag'}” updated`)
            router.push('/x/tags')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setSubmitError(message)
            toast('danger', message)
        } finally {
            setIsSubmitting(false)
        }
    }

    if (isLoading) {
        return (
            <AdminShell title="Edit Tag" backHref="/x/tags" backLabel="Tags">
                <div className="space-y-3" aria-busy="true" aria-live="polite">
                    <div
                        className="h-14 animate-pulse border border-line bg-bg"
                        style={{ opacity: 0.6 }}
                    />
                    <div
                        className="h-24 animate-pulse border border-line bg-bg"
                        style={{ opacity: 0.45 }}
                    />
                    <div
                        className="h-32 animate-pulse border border-line bg-bg"
                        style={{ opacity: 0.3 }}
                    />
                </div>
            </AdminShell>
        )
    }

    if (error) {
        return (
            <AdminShell title="Edit Tag" backHref="/x/tags" backLabel="Tags">
                <p
                    role="alert"
                    className="flex gap-3 border border-danger-line bg-danger-bg px-4 py-3 font-mono text-sm leading-relaxed text-danger"
                >
                    <span
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-danger-line bg-danger-hover-bg text-[11px]"
                        aria-hidden="true"
                    >
                        !
                    </span>
                    <span>{error}</span>
                </p>
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit Tag" backHref="/x/tags" backLabel="Tags">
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
            ></div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="space-y-6">
                    <div
                        className="space-y-6"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.08s both',
                        }}
                    >
                        <section className="relative overflow-hidden">
                            <div className="space-y-5">
                                <div>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                        01 — Edit tag
                                    </p>
                                    <p className="mt-1 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-text-muted">
                                        Name, description & icon — slug updates
                                        on save.
                                    </p>
                                    <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] leading-relaxed text-text-mid">
                                        <span className="inline-flex items-center gap-1.5 border border-line bg-bg px-2.5 py-1 text-[10px] tracking-[0.08em] text-text-main">
                                            <HugeiconsIcon
                                                icon={HashIcon}
                                                size={10}
                                            />
                                            /{slug}
                                        </span>
                                        {slugChanged && (
                                            <span
                                                className="inline-flex items-center gap-1.5 border border-accent/20 bg-accent/10 px-2.5 py-1 text-[10px] tracking-[0.08em] text-accent"
                                                aria-live="polite"
                                            >
                                                → /{previewSlug}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="tag-name"
                                        className={labelClassName}
                                    >
                                        Tag Name{' '}
                                        <span
                                            aria-hidden="true"
                                            className="text-danger"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <input
                                        id="tag-name"
                                        ref={nameRef}
                                        type="text"
                                        value={name}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        onBlur={() => setTouched(true)}
                                        className={`${inputClassName} h-11 ${showNameError ? 'border-danger-line focus-visible:border-danger focus-visible:ring-danger/60' : ''}`}
                                        required
                                        aria-required="true"
                                        aria-invalid={
                                            showNameError ? 'true' : 'false'
                                        }
                                        aria-describedby="tag-slug-help"
                                        autoFocus
                                    />
                                    <div
                                        id="tag-slug-help"
                                        className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px]"
                                    >
                                        <span className="inline-flex items-center gap-1.5 border border-line bg-bg px-2 py-1 text-text-muted">
                                            current:{' '}
                                            <span className="text-text-mid">
                                                /{slug}
                                            </span>
                                        </span>
                                        <span className="text-text-muted">
                                            →
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1.5 border px-2 py-1 ${slugChanged ? 'border-accent/30 bg-accent/10 text-accent' : 'border-line bg-bg text-text-mid'}`}
                                        >
                                            preview: /{previewSlug || '—'}
                                        </span>
                                    </div>
                                    {showNameError && (
                                        <p
                                            role="alert"
                                            className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-danger"
                                        >
                                            <span
                                                className="inline-flex h-1.5 w-1.5 rounded-full bg-danger"
                                                aria-hidden="true"
                                            />{' '}
                                            Tag name is required.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="tag-description"
                                        className={labelClassName}
                                    >
                                        Description
                                    </label>
                                    <textarea
                                        id="tag-description"
                                        rows={3}
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        className={`${inputClassName} min-h-[88px] resize-y py-3`}
                                        placeholder="Short description of this tag..."
                                        aria-describedby="tag-desc-help"
                                    />
                                    <div className="mt-2 flex items-center justify-between">
                                        <p
                                            id="tag-desc-help"
                                            className="font-mono text-[10px] tracking-[0.06em] text-text-mid"
                                        >
                                            Shown as helper on tag filters.
                                        </p>
                                        <span className="font-mono text-[9px] tracking-[0.08em] text-text-muted tabular-nums">
                                            {description.length} chars
                                        </span>
                                    </div>
                                </div>

                                <IconPicker
                                    selected={icon}
                                    onChange={setIcon}
                                />
                            </div>
                        </section>

                        {/* Mobile live preview */}
                        <section className="relative overflow-hidden md:hidden">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                Live preview
                            </p>
                            <div className="mt-3 flex items-center gap-3 border border-line bg-bg px-3 py-3">
                                <span className="inline-flex h-8 w-8 items-center justify-center border border-line bg-bg text-accent">
                                    {IconComp ? (
                                        <HugeiconsIcon
                                            icon={IconComp}
                                            size={14}
                                        />
                                    ) : (
                                        <HugeiconsIcon
                                            icon={Tag01Icon}
                                            size={14}
                                        />
                                    )}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate font-mono text-[13px] font-medium text-text-main">
                                        {name.trim() || 'untitled'}
                                    </p>
                                    <p className="font-mono text-[10px] tracking-[0.08em] text-text-mid">
                                        /{previewSlug || '—'}
                                    </p>
                                </div>
                            </div>
                            {slugChanged && (
                                <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-accent">
                                    Slug will update from previous /{slug}
                                </p>
                            )}
                        </section>
                    </div>

                    <div
                        className="space-y-4"
                        style={{
                            animation:
                                'reveal-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.14s both',
                        }}
                    >
                        {/* Desktop live preview */}
                        <section className="relative overflow-hidden hidden md:block">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                Live preview
                            </p>
                            <div className="mt-3 flex items-center gap-3 border border-line bg-bg px-3 py-3">
                                <span className="inline-flex h-8 w-8 items-center justify-center border border-line bg-bg text-accent">
                                    {IconComp ? (
                                        <HugeiconsIcon
                                            icon={IconComp}
                                            size={14}
                                        />
                                    ) : (
                                        <HugeiconsIcon
                                            icon={Tag01Icon}
                                            size={14}
                                        />
                                    )}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate font-mono text-[13px] font-medium text-text-main">
                                        {name.trim() || 'untitled'}
                                    </p>
                                    <p className="flex items-center gap-1 font-mono text-[10px] tracking-[0.08em] text-text-mid">
                                        <HugeiconsIcon
                                            icon={HashIcon}
                                            size={10}
                                        />
                                        /{previewSlug || '—'}
                                    </p>
                                </div>
                            </div>
                            <div
                                className="mt-3 h-px w-full origin-left bg-accent/30"
                                style={{
                                    animation:
                                        'line-grow 600ms cubic-bezier(0.16,1,0.3,1) 0.2s both',
                                }}
                                aria-hidden="true"
                            />
                            <p className="mt-2 font-mono text-[10px] leading-relaxed text-text-mid">
                                {description.trim() || 'No description yet.'}
                            </p>
                            {slugChanged && (
                                <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-accent">
                                    Slug will update from previous /{slug}
                                </p>
                            )}
                        </section>

                        <section className="relative overflow-hidden">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                Guidance
                            </p>
                            <p className="mt-3 font-mono text-[11px] leading-relaxed text-text-mid">
                                Changing the name updates the slug preview. Save
                                to apply the new URL — old links to{' '}
                                <span className="text-text-main">/{slug}</span>{' '}
                                will no longer resolve.
                            </p>
                            <div className="mt-4 border border-dashed border-line bg-bg px-3 py-2.5">
                                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-mid">
                                    Tip
                                </p>
                                <p className="mt-1 font-mono text-[10px] leading-relaxed text-text-muted">
                                    Keep tags singular and short when possible:{' '}
                                    <span className="text-text-mid">essay</span>{' '}
                                    over{' '}
                                    <span className="text-text-mid">
                                        essays
                                    </span>
                                    .
                                </p>
                            </div>
                        </section>
                    </div>
                </div>

                {submitError && (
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
                                Couldn&apos;t update tag
                            </p>
                            <p className="mt-1 font-mono text-xs leading-relaxed text-text-main">
                                {submitError}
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
                            onClick={() => router.push('/x/tags')}
                            className="font-mono text-sm tracking-[0.06em] text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Updating…' : 'Update Tag'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
