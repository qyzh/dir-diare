'use client'

import { useState, useEffect } from 'react'
import type { PostCitation } from '@/lib/posts'
import { inputClassName, labelClassName } from './formStyles'

interface CitationEditorProps {
    value: PostCitation | undefined
    onChange: (citation: PostCitation | undefined) => void
}

const EMPTY_CITATION: PostCitation = {
    author: '',
    title: '',
    url: '',
    publisher: '',
    year: '',
    note: '',
}

function hasCitationData(c: PostCitation): boolean {
    return Object.values(c).some((v) => v && v.trim() !== '')
}

export default function CitationEditor({
    value,
    onChange,
}: CitationEditorProps) {
    const [enabled, setEnabled] = useState(!!value && hasCitationData(value))
    const [local, setLocal] = useState<PostCitation>(value ?? EMPTY_CITATION)
    const [toggleInit, setToggleInit] = useState(false)
    const [copied, setCopied] = useState(false)

    const copyCiteSnippet = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText('<Cite />')
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }

    useEffect(() => {
        if (value && hasCitationData(value)) {
            setEnabled(true)
            setLocal(value)
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const toggle = (checked: boolean) => {
        if (!toggleInit) setToggleInit(true)
        setEnabled(checked)
        if (!checked) onChange(undefined)
        else onChange(hasCitationData(local) ? local : undefined)
    }

    const update = (field: keyof PostCitation, val: string) => {
        const next = { ...local, [field]: val }
        setLocal(next)
        onChange(hasCitationData(next) ? next : undefined)
    }

    return (
        <div className="border border-line bg-bg">
            {/* Header toggle — t-toggle double-bounce */}
            <div className="flex items-center gap-3 px-4 py-3">
                <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label="Enable citation"
                    data-on={enabled ? 'true' : 'false'}
                    className={`t-toggle relative inline-flex h-4 w-7 shrink-0 cursor-pointer items-center border ${toggleInit ? 'is-init' : ''} ${enabled ? 'border-accent bg-bg' : 'border-line bg-bg-hover'}`}
                    onClick={() => toggle(!enabled)}
                >
                    <span
                        className="t-toggle-thumb absolute left-0.5 h-3 w-3"
                        style={{ background: enabled ? '#c4aa7e' : '#666666' }}
                        aria-hidden="true"
                    />
                </button>
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                    Citation
                </span>
                {enabled && (
                    <span className="ml-auto font-mono text-[8px] uppercase tracking-wider text-accent">
                        Active
                    </span>
                )}
            </div>

            {enabled && (
                <div className="border-t border-line px-4 pb-4 pt-3 space-y-3">
                    <div className="flex items-center justify-between gap-2 border border-line bg-bg-card/60 px-3 py-2">
                        <div className="min-w-0">
                            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-text-dim">
                                Manuscript Reference
                            </p>
                            <p className="font-mono text-[10px] text-text-muted">
                                Insert{' '}
                                <code className="text-accent">
                                    &lt;Cite /&gt;
                                </code>{' '}
                                in text
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={copyCiteSnippet}
                            className="shrink-0 font-mono text-[8px] uppercase tracking-wider text-text-dim hover:text-accent px-2 py-1 border border-line bg-bg hover:border-accent transition-colors cursor-pointer"
                        >
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                    <Field
                        label="Author"
                        value={local.author ?? ''}
                        placeholder="e.g. Jane Doe"
                        onChange={(v) => update('author', v)}
                    />
                    <Field
                        label="Title of source"
                        value={local.title ?? ''}
                        placeholder="e.g. The Nature of Things"
                        onChange={(v) => update('title', v)}
                    />
                    <Field
                        label="URL"
                        value={local.url ?? ''}
                        placeholder="https://..."
                        onChange={(v) => update('url', v)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="Publisher"
                            value={local.publisher ?? ''}
                            placeholder="e.g. MIT Press"
                            onChange={(v) => update('publisher', v)}
                        />
                        <Field
                            label="Year"
                            value={local.year ?? ''}
                            placeholder="e.g. 2024"
                            onChange={(v) => update('year', v)}
                        />
                    </div>
                    <div>
                        <label className={labelClassName}>Note</label>
                        <textarea
                            rows={2}
                            value={local.note ?? ''}
                            onChange={(e) => update('note', e.target.value)}
                            className={`${inputClassName} resize-none`}
                            placeholder="Optional note or context..."
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

function Field({
    label,
    value,
    placeholder,
    onChange,
}: {
    label: string
    value: string
    placeholder?: string
    onChange: (v: string) => void
}) {
    return (
        <div>
            <label className={labelClassName}>{label}</label>
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={inputClassName}
                placeholder={placeholder}
            />
        </div>
    )
}
