'use client'

import { useState, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { icons } from 'lucide-react'
import { Hash, Tag as TagLucide, Sparkles, Layers, Eye } from 'lucide-react'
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
    const IconComp = icon
        ? (icons[icon as keyof typeof icons] as React.ComponentType<{
              size?: number
              className?: string
          }>)
        : null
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
                @keyframes reveal-up { from { opacity:0; transform:translateY(8px)} to { opacity:1; transform:translateY(0)} }
                @keyframes line-grow { from { transform:scaleX(0)} to { transform:scaleX(1)} }
                @media (prefers-reduced-motion: reduce) { [data-reveal] { animation:none !important } }
            `}</style>

            {/* Editorial header */}
            <div
                className="mb-8 md:mb-10"
                data-reveal
                style={{
                    animation:
                        'reveal-up 320ms cubic-bezier(0.16,1,0.3,1) both',
                }}
            >
                <div className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6 md:pb-8">
                    <div className="min-w-0 flex-1">
                        <div className="mb-3 flex items-center gap-2.5">
                            <span className="inline-flex h-5 items-center gap-1.5 border border-accent/20 bg-accent/10 px-2 font-mono text-[8px] uppercase tracking-[0.16em] text-accent">
                                <Sparkles
                                    size={10}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />{' '}
                                New taxonomy
                            </span>
                            <span
                                className="hidden h-px w-8 bg-line md:block"
                                aria-hidden="true"
                            />
                            <span className="font-mono text-[9px] tracking-[0.14em] text-text-mid uppercase">
                                — 01 / Define
                            </span>
                        </div>
                        <h2 className="max-w-[18ch] font-serif text-[26px] leading-[0.95] tracking-[-0.04em] text-text-bright md:text-[30px]">
                            Name the
                            <br />
                            <span className="font-serif italic font-normal text-accent">
                                thread.
                            </span>
                        </h2>
                        <p className="mt-3 max-w-[44ch] font-mono text-[11px] leading-relaxed text-text-mid">
                            Tags group writing on{' '}
                            <span className="text-text-main">/w</span> — keep
                            them short, lowercase, and reusable.
                        </p>
                    </div>
                    <div className="hidden shrink-0 md:block">
                        <div className="min-w-[220px] border border-line bg-bg-card p-4">
                            <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-text-mid">
                                Live preview
                            </p>
                            <div className="mt-3 flex items-center gap-3">
                                <span className="inline-flex h-8 w-8 items-center justify-center border border-line bg-bg text-accent">
                                    {IconComp ? (
                                        <IconComp size={14} />
                                    ) : (
                                        <TagLucide
                                            size={14}
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                    )}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate font-mono text-[13px] font-medium text-text-main">
                                        {name.trim() || 'untitled'}
                                    </p>
                                    <p className="flex items-center gap-1 font-mono text-[10px] tracking-[0.08em] text-text-mid">
                                        <Hash
                                            size={10}
                                            strokeWidth={1.75}
                                            aria-hidden="true"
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
                        </div>
                    </div>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                noValidate
                className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.9fr] lg:items-start"
            >
                {/* Left — form */}
                <section
                    className="relative overflow-hidden border border-line bg-bg-card"
                    data-reveal
                    style={{
                        animation:
                            'reveal-up 320ms cubic-bezier(0.16,1,0.3,1) 80ms both',
                    }}
                >
                    <span
                        className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t border-accent/20"
                        aria-hidden="true"
                    />
                    <span
                        className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r border-accent/15"
                        aria-hidden="true"
                    />
                    <div className="flex items-center gap-3 border-b border-line bg-bg px-5 py-3.5">
                        <span
                            className="inline-flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-mid"
                            aria-hidden="true"
                        >
                            <TagLucide size={12} strokeWidth={1.75} />
                        </span>
                        <div>
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-mid">
                                01 — Define tag
                            </p>
                            <p className="font-serif text-[12px] leading-none tracking-[-0.01em] text-text-mid">
                                Name, slug & icon
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5 p-5 md:p-6">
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
                                onChange={(e) => setName(e.target.value)}
                                onBlur={() => setTouched(true)}
                                className={`${inputClassName} h-11 ${showNameError ? 'border-danger-line focus-visible:border-danger focus-visible:ring-danger/60' : ''}`}
                                required
                                aria-required="true"
                                aria-invalid={showNameError ? 'true' : 'false'}
                                aria-describedby="tag-name-help tag-slug-preview"
                                placeholder="e.g. web development"
                                autoFocus
                            />
                            <div
                                id="tag-name-help"
                                className="mt-2 flex items-center justify-between gap-3"
                            >
                                <p className="font-mono text-[10px] tracking-[0.06em] text-text-mid">
                                    Lowercase, letters/numbers/hyphens only.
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
                                <span className="text-text-muted">slug:</span>
                                <span
                                    className={`tracking-[0.04em] ${slug ? 'text-accent' : 'text-text-muted'}`}
                                >
                                    {slug || '—'}
                                </span>
                            </div>
                            <p className="mt-2 font-mono text-[10px] leading-relaxed text-text-muted">
                                Auto-generated from the name and shown as{' '}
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
                                onChange={(e) => setDescription(e.target.value)}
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

                        <IconPicker selected={icon} onChange={setIcon} />
                    </div>
                </section>

                {/* Right — helper rail, sticky on desktop */}
                <div
                    className="space-y-4 lg:sticky lg:top-[76px]"
                    data-reveal
                    style={{
                        animation:
                            'reveal-up 320ms cubic-bezier(0.16,1,0.3,1) 140ms both',
                    }}
                >
                    {/* Mobile live preview (hidden on desktop where header preview lives) */}
                    <section className="border border-line bg-bg-card p-4 md:hidden">
                        <div className="flex items-center gap-2">
                            <Eye
                                size={12}
                                strokeWidth={1.75}
                                className="text-text-mid"
                                aria-hidden="true"
                            />
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-mid">
                                Live preview
                            </p>
                        </div>
                        <div className="mt-3 flex items-center gap-3 border border-line bg-bg px-3 py-3">
                            <span className="inline-flex h-8 w-8 items-center justify-center border border-line bg-bg-card text-accent">
                                {IconComp ? (
                                    <IconComp size={14} />
                                ) : (
                                    <TagLucide
                                        size={14}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                )}
                            </span>
                            <div className="min-w-0">
                                <p className="truncate font-mono text-[13px] font-medium text-text-main">
                                    {name.trim() || 'untitled'}
                                </p>
                                <p className="font-mono text-[10px] tracking-[0.08em] text-text-mid">
                                    /{slug || '—'}
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="border border-line bg-bg-card">
                        <div className="flex items-center gap-2.5 border-b border-line bg-bg px-5 py-3">
                            <span
                                className="inline-flex h-6 w-6 items-center justify-center border border-line bg-bg-card text-text-mid"
                                aria-hidden="true"
                            >
                                <Layers size={12} strokeWidth={1.75} />
                            </span>
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-mid">
                                Guidance
                            </p>
                        </div>
                        <div className="p-5">
                            <ul className="space-y-2.5 font-mono text-[11px] leading-relaxed text-text-mid">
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
                        </div>
                    </section>
                </div>

                {error && (
                    <div className="lg:col-span-2">
                        <p
                            role="alert"
                            aria-live="polite"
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
                    </div>
                )}

                <div
                    className="lg:col-span-2"
                    data-reveal
                    style={{
                        animation:
                            'reveal-up 320ms cubic-bezier(0.16,1,0.3,1) 180ms both',
                    }}
                >
                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/tags')}
                            className="min-h-[44px] cursor-pointer px-4 font-mono text-sm tracking-[0.06em] text-text-muted transition-colors duration-200 hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
                        >
                            Cancel
                        </button>
                        <UKButton
                            type="submit"
                            disabled={isLoading}
                            aria-busy={isLoading}
                            className="min-h-[44px]"
                        >
                            {isLoading ? 'Creating…' : 'Create Tag'}
                        </UKButton>
                    </FormActionBar>
                </div>
            </form>
        </AdminShell>
    )
}
