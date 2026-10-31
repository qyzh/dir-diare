'use client'

import { useState, useEffect } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import type { PostCitation } from '@/lib/posts'
import { inputClassName, labelClassName } from './formStyles'

interface CitationEditorProps {
    value: PostCitation | PostCitation[] | undefined
    onChange: (citation: PostCitation | PostCitation[] | undefined) => void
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
    return Object.values(c).some(
        (v) => typeof v === 'string' && v.trim() !== ''
    )
}

function toCitationList(
    val: PostCitation | PostCitation[] | undefined
): PostCitation[] {
    if (!val) return [EMPTY_CITATION]
    if (Array.isArray(val)) return val.length > 0 ? val : [EMPTY_CITATION]
    return [val]
}

export default function CitationEditor({
    value,
    onChange,
}: CitationEditorProps) {
    const initialList = toCitationList(value)
    const hasInitialData = initialList.some(hasCitationData)

    const [enabled, setEnabled] = useState(!!value && hasInitialData)
    const [items, setItems] = useState<PostCitation[]>(initialList)
    const [toggleInit, setToggleInit] = useState(false)
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

    useEffect(() => {
        if (value) {
            const list = toCitationList(value)
            if (list.some(hasCitationData)) {
                setEnabled(true)
                setItems(list)
            }
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const syncChange = (nextItems: PostCitation[]) => {
        const hasData = nextItems.some(hasCitationData)
        if (!hasData) {
            onChange(undefined)
        } else if (nextItems.length === 1) {
            onChange(nextItems[0])
        } else {
            onChange(nextItems)
        }
    }

    const toggle = (checked: boolean) => {
        if (!toggleInit) setToggleInit(true)
        setEnabled(checked)
        if (!checked) {
            onChange(undefined)
        } else {
            syncChange(items)
        }
    }

    const updateField = (
        index: number,
        field: keyof PostCitation,
        val: string
    ) => {
        const next = items.map((item, i) =>
            i === index ? { ...item, [field]: val } : item
        )
        setItems(next)
        syncChange(next)
    }

    const addSource = () => {
        const next = [...items, { ...EMPTY_CITATION }]
        setItems(next)
        syncChange(next)
    }

    const removeSource = (index: number) => {
        if (items.length <= 1) {
            const next = [{ ...EMPTY_CITATION }]
            setItems(next)
            syncChange(next)
            return
        }
        const next = items.filter((_, i) => i !== index)
        setItems(next)
        syncChange(next)
    }

    const copySnippet = (index: number) => {
        if (typeof navigator === 'undefined' || !navigator.clipboard) return
        const snippet =
            items.length === 1 && index === 0
                ? '<Cite />'
                : `<Cite n={${index + 1}} />`
        navigator.clipboard.writeText(snippet)
        setCopiedIndex(index)
        setTimeout(() => setCopiedIndex(null), 2000)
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
                        style={{
                            background: enabled
                                ? 'var(--color-accent)'
                                : 'var(--color-text-muted)',
                        }}
                        aria-hidden="true"
                    />
                </button>
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-text-dim">
                    Citation{' '}
                    {items.length > 1 ? `(${items.length} sources)` : ''}
                </span>
                {enabled && (
                    <span className="ml-auto font-mono text-[8px] uppercase tracking-wider text-accent">
                        Active
                    </span>
                )}
            </div>

            {enabled && (
                <div className="border-t border-line px-4 pb-4 pt-3 space-y-4">
                    {items.map((item, index) => {
                        const itemNum = index + 1
                        const citeSnippet =
                            items.length === 1 && index === 0
                                ? '<Cite />'
                                : `<Cite n={${itemNum}} />`

                        return (
                            <div
                                key={index}
                                className="border border-line bg-bg-card/40 p-3 space-y-3"
                            >
                                {/* Source item header bar */}
                                <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-2">
                                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-accent font-medium">
                                        Source [{itemNum}]
                                    </span>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => copySnippet(index)}
                                            className="font-mono text-[8px] uppercase tracking-wider text-text-dim hover:text-accent px-1.5 py-0.5 border border-line bg-bg hover:border-accent transition-colors cursor-pointer"
                                            title={`Copy ${citeSnippet} snippet`}
                                        >
                                            {copiedIndex === index
                                                ? 'Copied'
                                                : `Copy ${citeSnippet}`}
                                        </button>

                                        {items.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeSource(index)
                                                }
                                                className="text-text-muted hover:text-danger p-0.5 transition-colors cursor-pointer"
                                                title="Remove source"
                                                aria-label={`Remove source ${itemNum}`}
                                            >
                                                <HugeiconsIcon
                                                    icon={Delete02Icon}
                                                    size={12}
                                                />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <Field
                                    label="Author"
                                    value={item.author ?? ''}
                                    placeholder="e.g. Jane Doe"
                                    onChange={(v) =>
                                        updateField(index, 'author', v)
                                    }
                                />
                                <Field
                                    label="Title of source"
                                    value={item.title ?? ''}
                                    placeholder="e.g. The Nature of Things"
                                    onChange={(v) =>
                                        updateField(index, 'title', v)
                                    }
                                />
                                <Field
                                    label="URL"
                                    value={item.url ?? ''}
                                    placeholder="https://..."
                                    onChange={(v) =>
                                        updateField(index, 'url', v)
                                    }
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <Field
                                        label="Publisher"
                                        value={item.publisher ?? ''}
                                        placeholder="e.g. MIT Press"
                                        onChange={(v) =>
                                            updateField(index, 'publisher', v)
                                        }
                                    />
                                    <Field
                                        label="Year"
                                        value={item.year ?? ''}
                                        placeholder="e.g. 2024"
                                        onChange={(v) =>
                                            updateField(index, 'year', v)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Note
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={item.note ?? ''}
                                        onChange={(e) =>
                                            updateField(
                                                index,
                                                'note',
                                                e.target.value
                                            )
                                        }
                                        className={`${inputClassName} resize-none`}
                                        placeholder="Optional note or context..."
                                    />
                                </div>
                            </div>
                        )
                    })}

                    {/* Add another source button */}
                    <button
                        type="button"
                        onClick={addSource}
                        className="flex items-center justify-center gap-1.5 w-full py-2 border border-dashed border-line text-text-dim hover:text-accent hover:border-accent font-mono text-[9px] uppercase tracking-wider bg-bg transition-colors cursor-pointer"
                    >
                        <HugeiconsIcon icon={Add01Icon} size={11} />
                        Add another source
                    </button>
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
