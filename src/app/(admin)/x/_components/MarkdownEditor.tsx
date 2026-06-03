'use client'
import { type ChangeEvent, useRef, useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import MdxPreview from './MdxPreview'
import {
    Bold, Italic, Heading2, Heading3, Code, FileCode2,
    TextQuote, Minus, Link2, ImageUp,
    Info, AlertTriangle, XCircle, CheckCircle2, Star,
    MousePointerClick, Square, SquareDashed,
    Quote, MessageSquareQuote, AlignLeft,
    Highlighter, Tag, Maximize2, Minimize2,
    type LucideIcon,
} from 'lucide-react'

interface MarkdownEditorProps {
    value: string
    onChange: (value: string) => void
    rows?: number
    required?: boolean
    placeholder?: string
    /** localStorage key prefix for autosave. Defaults to the current pathname. */
    autoSaveKey?: string
}


type ToolbarAction = {
    icon: LucideIcon
    title: string
    group?: string
    wrap?: string[]
    placeholder?: string
    line?: string
    insert?: string
    block?: string
}

const TOOLBAR_ACTIONS: ToolbarAction[] = [
    { icon: Bold,       title: 'Bold',         wrap: ['**', '**'], placeholder: 'bold text' },
    { icon: Italic,     title: 'Italic',       wrap: ['*', '*'],   placeholder: 'italic text' },
    { icon: Heading2,   title: 'Heading 2',    line: '## ',        placeholder: 'Heading' },
    { icon: Heading3,   title: 'Heading 3',    line: '### ',       placeholder: 'Heading' },
    { icon: Code,       title: 'Inline code',  wrap: ['`', '`'],   placeholder: 'code' },
    { icon: FileCode2,  title: 'Code block',   block: '```\n',     placeholder: 'code' },
    { icon: TextQuote,  title: 'Blockquote',   line: '> ',         placeholder: 'quote' },
    { icon: Minus,      title: 'Divider',      insert: '\n\n---\n\n' },
    { icon: Link2,      title: 'Link',         wrap: ['[', '](url)'], placeholder: 'link text' },
]

type MdxAction = {
    icon: LucideIcon
    iconColor?: string
    title: string
    snippet: string
    group: string
}

// MDX component snippet actions — each inserts a ready-to-use JSX snippet
const MDX_ACTIONS: MdxAction[] = [
    // Callout variants
    { group: 'callout', icon: Info,             iconColor: '#5b8dd9', title: 'Callout: info',      snippet: '\n<Callout type="info">\nYour info here.\n</Callout>\n' },
    { group: 'callout', icon: AlertTriangle,    iconColor: '#d9a84e', title: 'Callout: warning',   snippet: '\n<Callout type="warning">\nYour warning here.\n</Callout>\n' },
    { group: 'callout', icon: XCircle,          iconColor: '#c07070', title: 'Callout: error',     snippet: '\n<Callout type="error">\nYour error here.\n</Callout>\n' },
    { group: 'callout', icon: CheckCircle2,     iconColor: '#6db87a', title: 'Callout: success',   snippet: '\n<Callout type="success">\nYour success here.\n</Callout>\n' },
    { group: 'callout', icon: Star,             iconColor: '#c4aa7e', title: 'Callout: important', snippet: '\n<Callout type="important">\nYour note here.\n</Callout>\n' },
    // Button variants
    { group: 'button',  icon: MousePointerClick, title: 'Button: primary',    snippet: '\n<Button variant="primary">Label</Button>\n' },
    { group: 'button',  icon: Square,            title: 'Button: secondary',  snippet: '\n<Button variant="secondary">Label</Button>\n' },
    { group: 'button',  icon: SquareDashed,      title: 'Button: outline',    snippet: '\n<Button variant="outline">Label</Button>\n' },
    // Blockquote models
    { group: 'quote',   icon: Quote,             title: 'Blockquote: accent',   snippet: '\n<blockquote model="accent">\nQuote text here.\n</blockquote>\n' },
    { group: 'quote',   icon: MessageSquareQuote,title: 'Blockquote: bordered', snippet: '\n<blockquote model="bordered">\nQuote text here.\n</blockquote>\n' },
    { group: 'quote',   icon: AlignLeft,         title: 'Blockquote: minimal',  snippet: '\n<blockquote model="minimal">\nQuote text here.\n</blockquote>\n' },
    // Mark highlights
    { group: 'mark',    icon: Highlighter, iconColor: '#c9a84e', title: 'Mark: yellow', snippet: '<mark color="yellow">highlighted</mark>' },
    { group: 'mark',    icon: Highlighter, iconColor: '#6db87a', title: 'Mark: green',  snippet: '<mark color="green">highlighted</mark>' },
    { group: 'mark',    icon: Highlighter, iconColor: '#c07070', title: 'Mark: red',    snippet: '<mark color="red">highlighted</mark>' },
    // TagUser
    { group: 'tag',     icon: Tag,               title: 'TagUser', snippet: '<TagUser>username</TagUser>' },
]

function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

export default function MarkdownEditor({ value, onChange, rows = 24, required, placeholder, autoSaveKey }: MarkdownEditorProps) {
    const [tab, setTab] = useState<'write' | 'preview'>('write')
    const [isFocusMode, setIsFocusMode] = useState(false)
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    // Preserve selection when toolbar buttons steal focus from the textarea
    const savedSelectionRef = useRef<{ start: number; end: number } | null>(null)

    // ── Autosave to localStorage ─────────────────────────────────────────────
    type AutoSaveStatus = 'idle' | 'pending' | 'saved'
    const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>('idle')
    const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const autoSaveKeyResolved = typeof window !== 'undefined'
        ? `md-autosave:${autoSaveKey ?? window.location.pathname}`
        : null

    // Trigger autosave whenever value changes
    useEffect(() => {
        if (!autoSaveKeyResolved) return
        setAutoSaveStatus('pending')
        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = setTimeout(() => {
            try {
                localStorage.setItem(autoSaveKeyResolved, JSON.stringify({ value, savedAt: Date.now() }))
                setAutoSaveStatus('saved')
                // Fade back to idle after 3s
                setTimeout(() => setAutoSaveStatus('idle'), 3000)
            } catch {
                // localStorage quota or SSR — silently ignore
            }
        }, 2000)
        return () => {
            if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value])

    // ── Undo / redo history ──────────────────────────────────────────────────
    // React's controlled textarea wipes the native undo stack on every render,
    // so we maintain our own ring buffer.
    const historyRef    = useRef<string[]>([value])
    const historyIdxRef = useRef<number>(0)
    const isUndoRedoRef = useRef<boolean>(false)
    const pendingPushRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    /** Immediately commit `val` to the history stack, discarding any redo future. */
    const commitHistory = useCallback((val: string) => {
        if (pendingPushRef.current) {
            clearTimeout(pendingPushRef.current)
            pendingPushRef.current = null
        }
        const history = historyRef.current
        const idx = historyIdxRef.current
        if (history[idx] === val) return            // no change
        const next = history.slice(0, idx + 1)
        next.push(val)
        historyRef.current = next
        historyIdxRef.current = next.length - 1
    }, [])

    /** Debounced push — groups rapid keystrokes into a single history entry. */
    const scheduleHistoryPush = useCallback((val: string) => {
        if (pendingPushRef.current) clearTimeout(pendingPushRef.current)
        pendingPushRef.current = setTimeout(() => {
            pendingPushRef.current = null
            const history = historyRef.current
            const idx = historyIdxRef.current
            if (history[idx] === val) return
            const next = history.slice(0, idx + 1)
            next.push(val)
            historyRef.current = next
            historyIdxRef.current = next.length - 1
        }, 400)
    }, [])

    const undo = useCallback(() => {
        if (pendingPushRef.current) {
            // Flush the pending debounced entry first so the current draft is saved
            clearTimeout(pendingPushRef.current)
            pendingPushRef.current = null
            const history = historyRef.current
            const idx = historyIdxRef.current
            if (history[idx] !== value) {
                const next = history.slice(0, idx + 1)
                next.push(value)
                historyRef.current = next
                historyIdxRef.current = next.length - 1
            }
        }
        const idx = historyIdxRef.current
        if (idx <= 0) return
        const prev = historyRef.current[idx - 1]
        historyIdxRef.current = idx - 1
        isUndoRedoRef.current = true
        onChange(prev)
    }, [value, onChange])

    const redo = useCallback(() => {
        const idx = historyIdxRef.current
        const history = historyRef.current
        if (idx >= history.length - 1) return
        const next = history[idx + 1]
        historyIdxRef.current = idx + 1
        isUndoRedoRef.current = true
        onChange(next)
    }, [onChange])

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const mod = e.ctrlKey || e.metaKey
        if (!mod) return
        if (e.key === 'z' && !e.shiftKey) {
            e.preventDefault()
            undo()
        } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
            e.preventDefault()
            redo()
        }
    }, [undo, redo])

    useEffect(() => {
        if (!isFocusMode) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsFocusMode(false)
        }
        window.addEventListener('keydown', onKey)
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', onKey)
            document.body.style.overflow = ''
        }
    }, [isFocusMode])

    const insertAtCursor = useCallback((snippet: string) => {
        const textarea = textareaRef.current
        if (!textarea) {
            const suffix = value.endsWith('\n') ? '' : '\n'
            const next = `${value}${suffix}${snippet}\n`
            commitHistory(value)
            onChange(next)
            scheduleHistoryPush(next)
            return
        }
        commitHistory(value)   // save pre-action state
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const before = value.slice(0, start)
        const after = value.slice(end)
        const next = `${before}${snippet}${after}`
        onChange(next)
        scheduleHistoryPush(next)
        setTab('write')
        const nextPos = start + snippet.length
        requestAnimationFrame(() => {
            textarea.focus()
            textarea.setSelectionRange(nextPos, nextPos)
        })
    }, [value, onChange, commitHistory, scheduleHistoryPush])

    // Build the snippet for an MDX action, injecting selected text when available
    const insertMdxAction = useCallback((action: MdxAction) => {
        const textarea = textareaRef.current
        // Use the saved selection (set onMouseDown) so we capture it before blur
        const sel = savedSelectionRef.current
        const start = sel?.start ?? (textarea?.selectionStart ?? value.length)
        const end   = sel?.end   ?? (textarea?.selectionEnd   ?? value.length)
        const selected = value.slice(start, end).trim()

        let snippet = action.snippet

        if (selected) {
            if (action.group === 'mark') {
                snippet = snippet.replace(/>([^<]+)<\/mark>/, `>${selected}</mark>`)
            } else if (action.group === 'tag') {
                snippet = snippet.replace(/>([^<]+)<\/TagUser>/, `>${selected}</TagUser>`)
            } else if (action.group === 'callout') {
                snippet = snippet.replace(/\n[^\n]+\n(<\/Callout>)/, `\n${selected}\n$1`)
            } else if (action.group === 'quote') {
                snippet = snippet.replace(/\n[^\n]+\n(<\/blockquote>)/, `\n${selected}\n$1`)
            } else if (action.group === 'button') {
                snippet = snippet.replace(/>([^<]+)(<\/Button>)/, `>${selected}$2`)
            }
        }

        commitHistory(value)   // save pre-action state
        const before = value.slice(0, start)
        const after  = value.slice(end)
        const next = `${before}${snippet}${after}`
        onChange(next)
        scheduleHistoryPush(next)
        savedSelectionRef.current = null
        setTab('write')
        const nextPos = start + snippet.length
        requestAnimationFrame(() => {
            if (!textarea) return
            textarea.focus()
            textarea.setSelectionRange(nextPos, nextPos)
        })
    }, [value, onChange, commitHistory, scheduleHistoryPush])

    const applyToolbarAction = useCallback((action: typeof TOOLBAR_ACTIONS[number]) => {
        const textarea = textareaRef.current
        if (!textarea) return

        commitHistory(value)   // save pre-action state

        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const selected = value.slice(start, end)

        if (action.insert) {
            insertAtCursor(action.insert)
            return
        }

        if (action.wrap) {
            const [open, close] = action.wrap
            const text = selected || action.placeholder || ''
            const snippet = `${open}${text}${close}`
            const before = value.slice(0, start)
            const after = value.slice(end)
            const next = `${before}${snippet}${after}`
            onChange(next)
            scheduleHistoryPush(next)
            requestAnimationFrame(() => {
                textarea.focus()
                textarea.setSelectionRange(start + open.length, start + open.length + text.length)
            })
            return
        }

        if (action.line) {
            const lineStart = value.lastIndexOf('\n', start - 1) + 1
            const before = value.slice(0, lineStart)
            const rest = value.slice(lineStart)
            const text = selected || action.placeholder || ''
            if (!selected) {
                const snippet = `${action.line}${text}`
                const next = `${before}${snippet}${rest.slice(0)}`
                onChange(next)
                scheduleHistoryPush(next)
                requestAnimationFrame(() => {
                    textarea.focus()
                    const pos = lineStart + action.line!.length
                    textarea.setSelectionRange(pos, pos + text.length)
                })
            } else {
                const before2 = value.slice(0, start)
                const after2 = value.slice(end)
                const next = `${before2}${action.line}${selected}${after2}`
                onChange(next)
                scheduleHistoryPush(next)
                requestAnimationFrame(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start + action.line!.length, end + action.line!.length)
                })
            }
            return
        }

        if (action.block) {
            const text = selected || action.placeholder || ''
            const snippet = `${action.block}${text}\n\`\`\``
            insertAtCursor(snippet)
        }
    }, [value, onChange, insertAtCursor, commitHistory, scheduleHistoryPush])

    const uploadImage = async (file: File) => {
        setIsUploadingImage(true)
        setUploadError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const response = await fetch('/api/images', { method: 'POST', body: formData })
            const payload = await response.json()
            if (!response.ok) throw new Error(payload?.error || 'Failed to upload image')
            insertAtCursor(`\n\n![${file.name}](${payload.url})\n\n`)
        } catch (error) {
            setUploadError(error instanceof Error ? error.message : 'Unknown upload error')
        } finally {
            setIsUploadingImage(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (file) uploadImage(file)
    }

    const wc = wordCount(value)
    const charCount = value.length

    return (
        <>
        <div
            style={{
                border: '1px solid #2c2820',
                background: '#0f0e0c',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {/* Top bar: tabs + upload */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    borderBottom: '1px solid #2c2820',
                    background: '#0a0908',
                }}
            >
                {(['write', 'preview'] as const).map((t) => (
                    <button
                        key={t}
                        type="button"
                        onClick={() => setTab(t)}
                        style={{
                            padding: '8px 16px',
                            fontSize: '10px',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                            cursor: 'pointer',
                            background: 'transparent',
                            border: 'none',
                            color: tab === t ? '#c4aa7e' : '#4a4038',
                            borderBottom: tab === t ? '2px solid #c4aa7e' : '2px solid transparent',
                            transition: 'color 0.15s',
                            fontFamily: 'monospace',
                        }}
                    >
                        {t}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingImage}
                    title={isUploadingImage ? 'Uploading...' : 'Upload image'}
                    style={{
                        padding: '8px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: isUploadingImage ? 'not-allowed' : 'pointer',
                        background: 'transparent',
                        border: 'none',
                        color: '#4a4038',
                        borderBottom: '2px solid transparent',
                        opacity: isUploadingImage ? 0.5 : 1,
                        transition: 'color 0.15s',
                        fontSize: '9px',
                        fontFamily: 'monospace',
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                    }}
                    onMouseEnter={(e) => { if (!isUploadingImage) e.currentTarget.style.color = '#8a7c6c' }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#4a4038' }}
                >
                    <ImageUp size={13} strokeWidth={1.75} />
                    {isUploadingImage ? 'uploading...' : ''}
                </button>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0', paddingRight: '4px' }}>
                    <span
                        style={{
                            paddingRight: '12px',
                            fontSize: '9px',
                            color: '#2a2520',
                            fontFamily: 'monospace',
                            letterSpacing: '0.08em',
                        }}
                    >
                        markdown
                    </span>
                    <button
                        type="button"
                        title="Focus mode (Esc to exit)"
                        onClick={() => setIsFocusMode(true)}
                        style={{
                            padding: '6px 8px',
                            display: 'flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                            background: 'transparent',
                            border: '1px solid #2a2520',
                            borderRadius: '3px',
                            color: '#4a4038',
                            transition: 'color 0.15s, border-color 0.15s',
                            marginRight: '4px',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#c4aa7e'
                            e.currentTarget.style.borderColor = '#c4aa7e'
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = '#4a4038'
                            e.currentTarget.style.borderColor = '#2a2520'
                        }}
                    >
                        <Maximize2 size={12} strokeWidth={1.75} />
                    </button>
                </div>
            </div>

            {/* Formatting toolbar — only in write mode */}
            {tab === 'write' && (
                <>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1px',
                        padding: '6px 8px',
                        borderBottom: '1px solid #1a1713',
                        background: '#0c0b09',
                        flexWrap: 'wrap',
                    }}
                >
                    {TOOLBAR_ACTIONS.map((action, i) => {
                        const Icon = action.icon
                        return (
                        <button
                            key={i}
                            type="button"
                            title={action.title}
                            onClick={() => applyToolbarAction(action)}
                            style={{
                                padding: '5px 7px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#6e6255',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: '3px',
                                cursor: 'pointer',
                                transition: 'color 0.1s, border-color 0.1s',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.color = '#c4aa7e'
                                e.currentTarget.style.borderColor = '#2a2520'
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.color = '#6e6255'
                                e.currentTarget.style.borderColor = 'transparent'
                            }}
                        >
                            <Icon size={13} strokeWidth={1.75} />
                        </button>
                        )
                    })}
                </div>
                {/* MDX component toolbar */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1px',
                        padding: '4px 8px',
                        borderBottom: '1px solid #141210',
                        background: '#09080600',
                        flexWrap: 'wrap',
                    }}
                >
                    <span style={{ fontSize: '8px', color: '#2a2520', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', paddingRight: '6px', flexShrink: 0 }}>mdx</span>
                    {['callout', 'button', 'quote', 'mark', 'tag'].map((group) => (
                        <span key={group} style={{ display: 'flex', alignItems: 'center', gap: '1px', marginRight: '6px' }}>
                            {MDX_ACTIONS.filter(a => a.group === group).map((action, i) => {
                                const Icon = action.icon
                                return (
                                <button
                                    key={i}
                                    type="button"
                                    title={action.title}
                                    onMouseDown={() => {
                                        // Save selection before the button click blurs the textarea
                                        const ta = textareaRef.current
                                        if (ta) savedSelectionRef.current = { start: ta.selectionStart, end: ta.selectionEnd }
                                    }}
                                    onClick={() => insertMdxAction(action)}
                                    style={{
                                        padding: '5px 6px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: action.iconColor ?? '#4a4038',
                                        background: 'transparent',
                                        border: '1px solid transparent',
                                        borderRadius: '3px',
                                        cursor: 'pointer',
                                        transition: 'color 0.1s, border-color 0.1s, background 0.1s',
                                        opacity: 0.6,
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.opacity = '1'
                                        e.currentTarget.style.borderColor = '#2a2520'
                                        e.currentTarget.style.background = '#110f0d'
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.opacity = '0.6'
                                        e.currentTarget.style.borderColor = 'transparent'
                                        e.currentTarget.style.background = 'transparent'
                                    }}
                                >
                                    <Icon size={13} strokeWidth={1.75} />
                                </button>
                                )
                            })}
                            <span style={{ width: '1px', height: '10px', background: '#1e1b18', display: 'inline-block', margin: '0 4px', flexShrink: 0 }} />
                        </span>
                    ))}
                </div>
                </>
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
            />

            {/* Write */}
            {tab === 'write' && (
                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={(e) => {
                        const v = e.target.value
                        if (isUndoRedoRef.current) {
                            isUndoRedoRef.current = false
                        } else {
                            scheduleHistoryPush(v)
                        }
                        onChange(v)
                    }}
                    onKeyDown={handleKeyDown}
                    rows={rows}
                    required={required}
                    placeholder={placeholder}
                    style={{
                        width: '100%',
                        background: 'transparent',
                        color: '#d4c9b4',
                        padding: '16px',
                        fontFamily: "'Courier Prime', 'Courier New', monospace",
                        fontSize: '0.9rem',
                        lineHeight: '1.75',
                        border: 'none',
                        outline: 'none',
                        resize: 'vertical',
                        display: 'block',
                        caretColor: '#c4aa7e',
                    }}
                />
            )}

            {/* Preview */}
            {tab === 'preview' && (
                <div style={{ minHeight: `${rows * 1.5}rem`, padding: '20px 24px' }}>
                    {value.trim() ? (
                        <div className="journal-article-body" style={{ '--article-ink': '#ddd4c9', '--article-ink-soft': '#b0a598', '--article-ink-muted': '#7a6e65', '--article-line': '#2c261f', '--article-accent': '#c4aa7e' } as React.CSSProperties}>
                            <MdxPreview source={value} />
                        </div>
                    ) : (
                        <span style={{ color: '#3a3228', fontFamily: 'monospace', fontSize: '12px' }}>Nothing to preview yet.</span>
                    )}
                </div>
            )}

            {uploadError && (
                <p
                    style={{
                        color: '#c07070',
                        fontSize: '11px',
                        margin: '8px 16px',
                        fontFamily: 'monospace',
                    }}
                >
                    {uploadError}
                </p>
            )}

            {/* Status bar */}
            <div
                style={{
                    borderTop: '1px solid #1a1713',
                    padding: '5px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    background: '#0a0908',
                }}
            >
                <span style={{ fontSize: '9px', color: '#3a3228', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
                    {wc} {wc === 1 ? 'word' : 'words'}
                </span>
                <span style={{ fontSize: '9px', color: '#2a2520', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
                    {charCount} chars
                </span>
                {/* Autosave indicator */}
                {autoSaveStatus !== 'idle' && (
                    <span style={{
                        marginLeft: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '9px',
                        fontFamily: 'monospace',
                        letterSpacing: '0.08em',
                        color: autoSaveStatus === 'saved' ? '#6db87a' : '#5a5040',
                        transition: 'color 0.4s',
                    }}>
                        <span style={{
                            width: '5px',
                            height: '5px',
                            borderRadius: '50%',
                            background: autoSaveStatus === 'saved' ? '#6db87a' : '#3a3228',
                            display: 'inline-block',
                            transition: 'background 0.4s',
                        }} />
                        {autoSaveStatus === 'saved' ? 'autosaved' : 'saving...'}
                    </span>
                )}
            </div>
        </div>

        {/* Focus mode overlay — rendered via portal */}
        {isFocusMode && typeof document !== 'undefined' && createPortal(
            <div
                style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 9999,
                    background: '#0c0a08',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {/* Focus mode top bar */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '10px 24px',
                        borderBottom: '1px solid #1a1713',
                        background: '#0a0908',
                        gap: '4px',
                        flexShrink: 0,
                    }}
                >
                    {(['write', 'preview'] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTab(t)}
                            style={{
                                padding: '6px 14px',
                                fontSize: '10px',
                                letterSpacing: '0.1em',
                                textTransform: 'uppercase',
                                cursor: 'pointer',
                                background: 'transparent',
                                border: 'none',
                                color: tab === t ? '#c4aa7e' : '#4a4038',
                                borderBottom: tab === t ? '2px solid #c4aa7e' : '2px solid transparent',
                                fontFamily: 'monospace',
                                transition: 'color 0.15s',
                            }}
                        >
                            {t}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingImage}
                        title={isUploadingImage ? 'Uploading...' : 'Upload image'}
                        style={{
                            padding: '6px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            cursor: isUploadingImage ? 'not-allowed' : 'pointer',
                            background: 'transparent',
                            border: 'none',
                            color: '#4a4038',
                            borderBottom: '2px solid transparent',
                            opacity: isUploadingImage ? 0.5 : 1,
                            fontSize: '9px',
                            fontFamily: 'monospace',
                            letterSpacing: '0.08em',
                            textTransform: 'uppercase',
                        }}
                    >
                        <ImageUp size={13} strokeWidth={1.75} />
                        {isUploadingImage ? 'uploading...' : ''}
                    </button>
                    <div style={{ flex: 1 }} />
                    <span style={{ fontSize: '9px', color: '#2a2520', fontFamily: 'monospace', letterSpacing: '0.1em', marginRight: '16px' }}>
                        {wc} words · {charCount} chars
                    </span>
                    <button
                        type="button"
                        onClick={() => setIsFocusMode(false)}
                        title="Exit focus mode (Esc)"
                        style={{
                            padding: '6px 8px',
                            display: 'flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                            background: 'transparent',
                            border: '1px solid #2a2520',
                            borderRadius: '3px',
                            color: '#4a4038',
                            transition: 'color 0.15s, border-color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#c4aa7e'
                            e.currentTarget.style.borderColor = '#c4aa7e'
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = '#4a4038'
                            e.currentTarget.style.borderColor = '#2a2520'
                        }}
                    >
                        <Minimize2 size={12} strokeWidth={1.75} />
                    </button>
                </div>

                {/* Focus mode toolbar */}
                {tab === 'write' && (
                    <>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1px',
                            padding: '6px 20px',
                            borderBottom: '1px solid #141210',
                            background: '#0a0908',
                            flexWrap: 'wrap',
                            flexShrink: 0,
                        }}
                    >
                        {TOOLBAR_ACTIONS.map((action, i) => {
                            const Icon = action.icon
                            return (
                            <button
                                key={i}
                                type="button"
                                title={action.title}
                                onClick={() => applyToolbarAction(action)}
                                style={{
                                    padding: '5px 7px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#6e6255',
                                    background: 'transparent',
                                    border: '1px solid transparent',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    transition: 'color 0.1s, border-color 0.1s',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.color = '#c4aa7e'
                                    e.currentTarget.style.borderColor = '#2a2520'
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.color = '#6e6255'
                                    e.currentTarget.style.borderColor = 'transparent'
                                }}
                            >
                                <Icon size={13} strokeWidth={1.75} />
                            </button>
                            )
                        })}
                    </div>
                    {/* Focus mode MDX component toolbar */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1px',
                            padding: '4px 20px',
                            borderBottom: '1px solid #0f0d0b',
                            background: '#09080600',
                            flexWrap: 'wrap',
                            flexShrink: 0,
                        }}
                    >
                        <span style={{ fontSize: '8px', color: '#2a2520', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', paddingRight: '6px', flexShrink: 0 }}>mdx</span>
                        {['callout', 'button', 'quote', 'mark', 'tag'].map((group) => (
                            <span key={group} style={{ display: 'flex', alignItems: 'center', gap: '1px', marginRight: '6px' }}>
                                {MDX_ACTIONS.filter(a => a.group === group).map((action, i) => {
                                    const Icon = action.icon
                                    return (
                                    <button
                                        key={i}
                                        type="button"
                                        title={action.title}
                                        onMouseDown={() => {
                                            const ta = textareaRef.current
                                            if (ta) savedSelectionRef.current = { start: ta.selectionStart, end: ta.selectionEnd }
                                        }}
                                        onClick={() => insertMdxAction(action)}
                                        style={{
                                            padding: '5px 6px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: action.iconColor ?? '#4a4038',
                                            background: 'transparent',
                                            border: '1px solid transparent',
                                            borderRadius: '3px',
                                            cursor: 'pointer',
                                            transition: 'color 0.1s, border-color 0.1s, background 0.1s',
                                            opacity: 0.6,
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.opacity = '1'
                                            e.currentTarget.style.borderColor = '#2a2520'
                                            e.currentTarget.style.background = '#110f0d'
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.opacity = '0.6'
                                            e.currentTarget.style.borderColor = 'transparent'
                                            e.currentTarget.style.background = 'transparent'
                                        }}
                                    >
                                        <Icon size={13} strokeWidth={1.75} />
                                    </button>
                                    )
                                })}
                                <span style={{ width: '1px', height: '10px', background: '#1e1b18', display: 'inline-block', margin: '0 4px', flexShrink: 0 }} />
                            </span>
                        ))}
                    </div>
                    </>
                )}

                {/* Focus mode writing area */}
                <div style={{ flex: 1, overflow: 'auto', display: 'flex', justifyContent: 'center' }}>
                    {tab === 'write' && (
                        <textarea
                            autoFocus
                            value={value}
                            onChange={(e) => {
                                const v = e.target.value
                                if (isUndoRedoRef.current) {
                                    isUndoRedoRef.current = false
                                } else {
                                    scheduleHistoryPush(v)
                                }
                                onChange(v)
                            }}
                            onKeyDown={handleKeyDown}
                            required={required}
                            placeholder={placeholder}
                            style={{
                                width: '100%',
                                maxWidth: '740px',
                                background: 'transparent',
                                color: '#d4c9b4',
                                padding: '48px 32px',
                                fontFamily: "'Courier Prime', 'Courier New', monospace",
                                fontSize: '1rem',
                                lineHeight: '1.85',
                                border: 'none',
                                outline: 'none',
                                resize: 'none',
                                height: '100%',
                                caretColor: '#c4aa7e',
                            }}
                        />
                    )}
                    {tab === 'preview' && (
                        <div style={{ width: '100%', maxWidth: '740px', padding: '48px 32px' }}>
                            {value.trim() ? (
                                <div className="journal-article-body" style={{ '--article-ink': '#ddd4c9', '--article-ink-soft': '#b0a598', '--article-ink-muted': '#7a6e65', '--article-line': '#2c261f', '--article-accent': '#c4aa7e' } as React.CSSProperties}>
                                    <MdxPreview source={value} />
                                </div>
                            ) : (
                                <span style={{ color: '#3a3228', fontFamily: 'monospace', fontSize: '12px' }}>Nothing to preview yet.</span>
                            )}
                        </div>
                    )}
                </div>

                {uploadError && (
                    <p style={{ color: '#c07070', fontSize: '11px', margin: '8px 24px', fontFamily: 'monospace' }}>
                        {uploadError}
                    </p>
                )}
            </div>,
            document.body
        )}
        </>
    )
}
