'use client'

import { useState, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { HashIcon, Tag01Icon } from '@hugeicons/core-free-icons'
import { HUGEICONS_MAP } from '@/lib/icon-registry'
import AdminShell from '../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../_components/formStyles'
import IconPicker from '../../_components/IconPicker'
import FormActionBar from '../../_components/ui/FormActionBar'
import { useToast } from '../../_components/ui/Toaster'

function slugify(input: string) {
    return input
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 64)
}

export default function CreateTagPage() {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [icon, setIcon] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [touched, setTouched] = useState(false)
    const nameRef = useRef<HTMLInputElement>(null)
    const router = useRouter()
    const { toast } = useToast()

    const slug = useMemo(() => slugify(name), [name])
    const IconComp = icon ? HUGEICONS_MAP[icon] : null
    const showNameError = touched && !name.trim()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) {
            setTouched(true)
            setError('Tag name is required.')
            nameRef.current?.focus()
            return
        }
        setIsLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/tags', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim(),
                    icon,
                }),
            })
            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || 'Failed to create tag')
            }
            toast('success', `“${name.trim() || 'Tag'}” created`)
            router.push('/x/tags')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AdminShell title="Create Tag" backHref="/x/tags" backLabel="Tags">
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
                                        01 — Define tag
                                    </p>
                                    <p className="mt-1 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-text-muted">
                                        Name, slug & icon — shown on /w.
                                    </p>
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
                                        aria-describedby="tag-name-help tag-slug-preview"
                                        placeholder="e.g. web development"
                                        autoFocus
                                    />
                                    <div
                                        id="tag-name-help"
                                        className="mt-2 flex items-center justify-between gap-3"
                                    >
                                        <p className="font-mono text-[10px] tracking-[0.06em] text-text-mid">
                                            Lowercase, letters/numbers/hyphens
                                            only.
                                        </p>
                                        <span className="font-mono text-[9px] tracking-[0.08em] text-text-muted tabular-nums">
                                            {name.length} chars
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
                                    <div
                                        id="tag-slug-preview"
                                        className="mt-3 inline-flex items-center gap-2 border border-line bg-bg px-2.5 py-1.5 font-mono text-[11px]"
                                    >
                                        <span className="text-text-muted">
                                            slug:
                                        </span>
                                        <span
                                            className={`tracking-[0.04em] ${slug ? 'text-accent' : 'text-text-muted'}`}
                                        >
                                            {slug || '—'}
                                        </span>
                                    </div>
                                    <p className="mt-2 font-mono text-[10px] leading-relaxed text-text-muted">
                                        Auto-generated from the name and shown
                                        as{' '}
                                        <span className="text-text-mid">
                                            /{slug || '…'}
                                        </span>{' '}
                                        in URLs.
                                    </p>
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
                                        aria-describedby="tag-desc-help"
                                        placeholder="Short description — where this tag is used…"
                                    />
                                    <div className="mt-2 flex items-center justify-between">
                                        <p
                                            id="tag-desc-help"
                                            className="font-mono text-[10px] tracking-[0.06em] text-text-mid"
                                        >
                                            Optional but helps taxonomy clarity.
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
                                    <p className="flex items-center gap-1 font-mono text-[10px] tracking-[0.08em] text-text-mid">
                                        <HugeiconsIcon
                                            icon={HashIcon}
                                            size={10}
                                        />
                                        /{slug || '—'}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-2 font-mono text-[10px] leading-relaxed text-text-muted">
                                {description.trim() || 'No description yet.'}
                            </p>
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
                                        /{slug || '—'}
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
                        </section>

                        <section className="relative overflow-hidden">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                                Guidance
                            </p>
                            <ul className="mt-3 space-y-2.5 font-mono text-[11px] leading-relaxed text-text-mid">
                                <li className="flex gap-2">
                                    <span
                                        className="text-accent"
                                        aria-hidden="true"
                                    >
                                        —
                                    </span>
                                    <span>
                                        Prefer one word or hyphenated:{' '}
                                        <span className="text-text-main">
                                            design
                                        </span>
                                        ,{' '}
                                        <span className="text-text-main">
                                            web-dev
                                        </span>{' '}
                                        — avoid spaces.
                                    </span>
                                </li>
                                <li className="flex gap-2">
                                    <span
                                        className="text-accent"
                                        aria-hidden="true"
                                    >
                                        —
                                    </span>
                                    <span>
                                        Reuse tags; don’t create near-duplicates
                                        like{' '}
                                        <span className="text-text-main">
                                            js
                                        </span>{' '}
                                        +{' '}
                                        <span className="text-text-main">
                                            javascript
                                        </span>
                                        .
                                    </span>
                                </li>
                                <li className="flex gap-2">
                                    <span
                                        className="text-accent"
                                        aria-hidden="true"
                                    >
                                        —
                                    </span>
                                    <span>
                                        Icon is optional — it appears beside the
                                        name in the tag list.
                                    </span>
                                </li>
                            </ul>
                            <div className="mt-4 border border-dashed border-line bg-bg px-3 py-2.5">
                                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-mid">
                                    How it appears
                                </p>
                                <p className="mt-1 font-mono text-[10px] leading-relaxed text-text-muted">
                                    On{' '}
                                    <span className="text-text-main">/w</span>{' '}
                                    the tag renders as a pill: icon + name. Slug
                                    is used in URLs like{' '}
                                    <span className="text-text-mid">
                                        /w/tags/{slug || '…'}
                                    </span>
                                    .
                                </p>
                            </div>
                        </section>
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
                                Couldn&apos;t create tag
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
                            onClick={() => router.push('/x/tags')}
                            className="font-mono text-sm tracking-[0.06em] text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton type="submit" disabled={isLoading}>
                            {isLoading ? 'Creating…' : 'Create Tag'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
