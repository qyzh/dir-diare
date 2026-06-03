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

export default function CitationEditor({ value, onChange }: CitationEditorProps) {
    const [enabled, setEnabled] = useState(!!value && hasCitationData(value))
    const [local, setLocal] = useState<PostCitation>(value ?? EMPTY_CITATION)

    // Sync when parent provides an initial value (e.g. edit page load)
    useEffect(() => {
        if (value && hasCitationData(value)) {
            setEnabled(true)
            setLocal(value)
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const toggle = (checked: boolean) => {
        setEnabled(checked)
        if (!checked) {
            onChange(undefined)
        } else {
            onChange(hasCitationData(local) ? local : undefined)
        }
    }

    const update = (field: keyof PostCitation, val: string) => {
        const next = { ...local, [field]: val }
        setLocal(next)
        onChange(hasCitationData(next) ? next : undefined)
    }

    return (
        <div className="border border-[#1e1b17] bg-[#0c0b09]">
            {/* Header toggle */}
            <label className="flex cursor-pointer items-center gap-3 px-4 py-3 select-none">
                <div className="relative flex-shrink-0">
                    <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => toggle(e.target.checked)}
                        className="sr-only peer"
                    />
                    <div className="w-7 h-4 bg-[#1a1814] border border-[#2a2520] peer-checked:border-[#c4aa7e] transition-colors duration-150 relative">
                        <div
                            className={`absolute top-0.5 h-3 w-3 transition-all duration-150 ${
                                enabled
                                    ? 'left-[calc(100%-14px)] bg-[#c4aa7e]'
                                    : 'left-0.5 bg-[#3a3530]'
                            }`}
                        />
                    </div>
                </div>
                <span className="text-[9px] uppercase tracking-[0.18em] text-[#4a4038] font-mono">
                    Citation
                </span>
                {enabled && (
                    <span className="ml-auto text-[8px] tracking-wider font-mono text-[#c4aa7e] uppercase">
                        Active
                    </span>
                )}
            </label>

            {/* Fields */}
            {enabled && (
                <div className="border-t border-[#1e1b17] px-4 pb-4 pt-3 space-y-3">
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
