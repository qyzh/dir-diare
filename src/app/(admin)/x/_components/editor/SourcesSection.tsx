'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import { hasCitationData, type PostCitation } from '@/lib/shared/citations'
import { inputClassName, labelClassName } from '../ui/formStyles'
import {
    citationSummary,
    citeSnippet,
    fromCitationList,
    toCitationList,
    type StoredCitation,
} from './citationList'

interface SourcesSectionProps {
    /** Becomes the section's DOM id, so other parts of the form can link to it. */
    id: string
    value: StoredCitation | undefined
    onChange: (citation: StoredCitation | undefined) => void
}

/** A source being edited. `key` and `open` live only in the form, never in the saved post. */
interface SourceEntry {
    key: number
    open: boolean
    data: PostCitation
}

const EMPTY_SOURCE: PostCitation = {
    author: '',
    title: '',
    url: '',
    publisher: '',
    year: '',
    note: '',
}

const COPIED_MS = 2000
const REMOVED_NOTE_MS = 5000

const miniButtonBase =
    'inline-flex h-8 pointer-coarse:h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap border border-line bg-bg px-2.5 font-mono text-xs text-text-dim transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent'

const miniButtonClassName = `${miniButtonBase} hover:border-accent hover:text-accent`

/**
 * The post's sources, in the writing column. Numbers follow the list order,
 * which is what `<Cite n={…} />` in the text points at. No sources saves as
 * no citation, so there is no on/off switch.
 */
export default function SourcesSection({
    id,
    value,
    onChange,
}: SourcesSectionProps) {
    const uid = useId()
    const headingId = `${uid}-heading`

    // The first card starts open, the rest folded to one line. Keys are
    // plain indexes at first, then a counter, so a removed card never hands
    // its typed text or open state to the card that moves up.
    const [entries, setEntries] = useState<SourceEntry[]>(() =>
        toCitationList(value).map((data, i) => ({
            key: i,
            open: i === 0,
            data,
        }))
    )
    const nextKey = useRef(entries.length)
    const addButtonRef = useRef<HTMLButtonElement>(null)
    // A card to focus once it has rendered (a new one) or the add button after a removal.
    const focusAfterRender = useRef<number | 'add' | null>(null)

    const [copiedKey, setCopiedKey] = useState<number | null>(null)
    const [removedNote, setRemovedNote] = useState<string | null>(null)
    const timers = useRef<{ copied?: number; note?: number }>({})

    useEffect(() => {
        const pending = timers.current
        return () => {
            window.clearTimeout(pending.copied)
            window.clearTimeout(pending.note)
        }
    }, [])

    useEffect(() => {
        const target = focusAfterRender.current
        if (target === null) return
        focusAfterRender.current = null
        if (target === 'add') addButtonRef.current?.focus()
        else document.getElementById(fieldId(uid, target, 'author'))?.focus()
    }, [entries, uid])

    const commit = (next: SourceEntry[]) => {
        setEntries(next)
        onChange(fromCitationList(next.map((e) => e.data)))
    }

    const updateField = (
        key: number,
        field: keyof PostCitation,
        text: string
    ) => {
        commit(
            entries.map((e) =>
                e.key === key ? { ...e, data: { ...e.data, [field]: text } } : e
            )
        )
    }

    const toggleOpen = (key: number) => {
        setEntries(
            entries.map((e) => (e.key === key ? { ...e, open: !e.open } : e))
        )
    }

    const addSource = () => {
        const key = nextKey.current++
        focusAfterRender.current = key
        commit([...entries, { key, open: true, data: { ...EMPTY_SOURCE } }])
    }

    const removeSource = (key: number) => {
        const index = entries.findIndex((e) => e.key === key)
        const wasLast = index === entries.length - 1
        focusAfterRender.current = 'add'
        commit(entries.filter((e) => e.key !== key))
        window.clearTimeout(timers.current.note)
        if (wasLast) {
            setRemovedNote(null)
            return
        }
        setRemovedNote(
            `Source ${index + 1} removed. The sources after it moved up one number, so check your <Cite n> markers.`
        )
        timers.current.note = window.setTimeout(
            () => setRemovedNote(null),
            REMOVED_NOTE_MS
        )
    }

    const copySnippet = (key: number, index: number) => {
        if (typeof navigator === 'undefined' || !navigator.clipboard) return
        navigator.clipboard
            .writeText(citeSnippet(index, entries.length))
            .then(() => {
                setCopiedKey(key)
                window.clearTimeout(timers.current.copied)
                timers.current.copied = window.setTimeout(
                    () => setCopiedKey(null),
                    COPIED_MS
                )
            })
            .catch(() => {})
    }

    const count = entries.length

    return (
        <section
            id={id}
            aria-labelledby={headingId}
            // minmax(0,1fr): an auto grid column grows to fit a folded card's
            // one-line summary and pushes the section past the writing column.
            className="scroll-mt-20 grid grid-cols-[minmax(0,1fr)] gap-3.5 border-t border-dashed border-line pt-5"
        >
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5">
                <div>
                    <h2
                        id={headingId}
                        className="font-serif text-xl leading-tight text-text-bright"
                    >
                        Sources
                        {count > 0 && (
                            <span className="ml-1.5 text-[15px] text-text-muted">
                                {count}
                            </span>
                        )}
                    </h2>
                    <p className="mt-1 text-xs text-text-muted">
                        Numbered in this order. Point at one in the text with{' '}
                        <code className="text-accent">{'<Cite n={…} />'}</code>.
                    </p>
                </div>
                <button
                    ref={addButtonRef}
                    type="button"
                    onClick={addSource}
                    className="inline-flex h-9 pointer-coarse:h-11 cursor-pointer items-center gap-1.5 border border-line bg-bg-card px-3.5 font-mono text-[13px] text-text-main transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                >
                    <HugeiconsIcon icon={Add01Icon} size={13} />
                    Add source
                </button>
            </div>

            {/* Always mounted so screen readers announce the text when it appears. */}
            <p
                role="status"
                className={
                    removedNote
                        ? 'border-l-2 border-accent-dim px-2.5 py-1 text-xs text-accent'
                        : 'sr-only'
                }
            >
                {removedNote}
            </p>

            {count === 0 ? (
                <div className="border border-dashed border-line p-5 text-center text-[13px] text-text-muted">
                    No sources yet. Add one if the post quotes or leans on
                    something.
                </div>
            ) : (
                <ul className="space-y-3">
                    {entries.map((entry, index) => (
                        <li key={entry.key}>
                            <SourceCard
                                uid={uid}
                                entry={entry}
                                index={index}
                                count={count}
                                copied={copiedKey === entry.key}
                                onField={(field, text) =>
                                    updateField(entry.key, field, text)
                                }
                                onToggle={() => toggleOpen(entry.key)}
                                onCopy={() => copySnippet(entry.key, index)}
                                onRemove={() => removeSource(entry.key)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

function fieldId(uid: string, key: number, field: keyof PostCitation): string {
    return `${uid}-${key}-${field}`
}

function SourceCard({
    uid,
    entry,
    index,
    count,
    copied,
    onField,
    onToggle,
    onCopy,
    onRemove,
}: {
    uid: string
    entry: SourceEntry
    index: number
    count: number
    copied: boolean
    onField: (field: keyof PostCitation, text: string) => void
    onToggle: () => void
    onCopy: () => void
    onRemove: () => void
}) {
    const { data, open } = entry
    const number = index + 1
    const snippet = citeSnippet(index, count)
    const id = (field: keyof PostCitation) => fieldId(uid, entry.key, field)

    return (
        <div className="border border-line bg-bg-card/40">
            <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5 ${open ? 'border-b border-line/60' : ''}`}
            >
                <span className="text-[13px] text-accent">[{number}]</span>
                {open ? (
                    <span className="flex-1" />
                ) : (
                    // Folded: the summary doubles as the way back open.
                    <button
                        type="button"
                        onClick={onToggle}
                        aria-expanded={false}
                        className={`min-w-0 flex-1 cursor-pointer truncate py-1 text-left text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${hasCitationData(data) ? 'text-text-main' : 'text-text-muted'}`}
                    >
                        {citationSummary(data)}
                    </button>
                )}
                <div className="ml-auto flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onCopy}
                        title={`Copy ${snippet} to paste into the text`}
                        className={miniButtonClassName}
                    >
                        {copied ? 'Copied' : `Copy ${snippet}`}
                    </button>
                    <button
                        type="button"
                        onClick={onToggle}
                        aria-expanded={open}
                        aria-label={`${open ? 'Fold' : 'Open'} source ${number}`}
                        className={miniButtonClassName}
                    >
                        {open ? 'Fold' : 'Open'}
                    </button>
                    <button
                        type="button"
                        onClick={onRemove}
                        aria-label={`Remove source ${number}`}
                        className={`${miniButtonBase} hover:border-danger hover:text-danger`}
                    >
                        <HugeiconsIcon icon={Delete02Icon} size={12} />
                        Remove
                    </button>
                </div>
            </div>

            {open && (
                <div className="grid gap-3.5 p-3.5">
                    <div className="grid gap-3.5 sm:grid-cols-[minmax(0,1fr)_7rem]">
                        <div>
                            <label
                                htmlFor={id('author')}
                                className={labelClassName}
                            >
                                Author
                            </label>
                            <input
                                id={id('author')}
                                type="text"
                                value={data.author ?? ''}
                                onChange={(e) =>
                                    onField('author', e.target.value)
                                }
                                placeholder="e.g. Jane Doe"
                                className={inputClassName}
                            />
                        </div>
                        <div>
                            <label
                                htmlFor={id('year')}
                                className={labelClassName}
                            >
                                Year
                            </label>
                            <input
                                id={id('year')}
                                type="text"
                                inputMode="numeric"
                                maxLength={4}
                                value={data.year ?? ''}
                                onChange={(e) =>
                                    onField('year', e.target.value)
                                }
                                placeholder="2024"
                                className={inputClassName}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor={id('title')} className={labelClassName}>
                            Title of source
                        </label>
                        <input
                            id={id('title')}
                            type="text"
                            value={data.title ?? ''}
                            onChange={(e) => onField('title', e.target.value)}
                            placeholder="e.g. The Nature of Things"
                            className={inputClassName}
                        />
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        <div>
                            <label
                                htmlFor={id('url')}
                                className={labelClassName}
                            >
                                URL
                            </label>
                            {/* Not type="url": browser validation would block saving a half-typed address. */}
                            <input
                                id={id('url')}
                                type="text"
                                inputMode="url"
                                spellCheck={false}
                                value={data.url ?? ''}
                                onChange={(e) => onField('url', e.target.value)}
                                placeholder="https://…"
                                className={inputClassName}
                            />
                        </div>
                        <div>
                            <label
                                htmlFor={id('publisher')}
                                className={labelClassName}
                            >
                                Publisher
                            </label>
                            <input
                                id={id('publisher')}
                                type="text"
                                value={data.publisher ?? ''}
                                onChange={(e) =>
                                    onField('publisher', e.target.value)
                                }
                                placeholder="e.g. MIT Press"
                                className={inputClassName}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor={id('note')} className={labelClassName}>
                            Note
                        </label>
                        <textarea
                            id={id('note')}
                            rows={3}
                            value={data.note ?? ''}
                            onChange={(e) => onField('note', e.target.value)}
                            placeholder="Optional: page, chapter or why it matters"
                            className={`${inputClassName} resize-y`}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
