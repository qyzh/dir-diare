'use client'
import {
    type ChangeEvent,
    useRef,
    useState,
    useCallback,
    useEffect,
} from 'react'
import { createPortal } from 'react-dom'
import MdxPreview from './MdxPreview'
import PreviewSelectionToolbar, {
    readPreviewSelection,
    type PreviewFormatAction,
    type PreviewSelection,
} from './PreviewSelectionToolbar'
import { splitMarkdownBlocks, wrapFirstOccurrence } from './markdownBlocks'
import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    BoldIcon,
    ItalicIcon,
    StrikethroughIcon,
    CircleIcon,
    TextUnderlineIcon,
    ArrowLeft02Icon,
    ArrowRight02Icon,
    Heading02Icon,
    Heading03Icon,
    CodeIcon,
    FileCodeIcon,
    QuoteUpIcon,
    MinusSignIcon,
    Link02Icon,
    ImageUploadIcon,
    Image01Icon,
    InformationCircleIcon,
    Alert02Icon,
    CancelCircleIcon,
    CheckmarkCircle02Icon,
    StarIcon,
    Cursor02Icon,
    SquareIcon,
    DashedLine01Icon,
    QuoteDownIcon,
    Message01Icon,
    AlignLeftIcon,
    HighlighterIcon,
    Tag01Icon,
    BookBookmark01Icon,
    Maximize01Icon,
    Minimize01Icon,
} from '@hugeicons/core-free-icons'

interface MarkdownEditorProps {
    value: string
    onChange: (value: string) => void
    rows?: number
    required?: boolean
    placeholder?: string
    /** localStorage key prefix for autosave. Defaults to the current pathname. */
    autoSaveKey?: string
    /**
     * Pilot: select text in preview to reveal a floating format toolbar.
     * Opt-in per page (posts first) — other editors keep legacy behavior.
     */
    previewToolbar?: boolean
}

type ToolbarAction = {
    icon: IconSvgObject
    title: string
    group?: string
    wrap?: string[]
    placeholder?: string
    line?: string
    insert?: string
    block?: string
}

const TOOLBAR_ACTIONS: ToolbarAction[] = [
    {
        icon: BoldIcon,
        title: 'Bold',
        wrap: ['**', '**'],
        placeholder: 'bold text',
    },
    {
        icon: ItalicIcon,
        title: 'Italic',
        wrap: ['*', '*'],
        placeholder: 'italic text',
    },
    {
        icon: StrikethroughIcon,
        title: 'Strikethrough',
        wrap: ['<Strike note="correction">', '</Strike>'],
        placeholder: 'wrong text',
    },
    {
        icon: Heading02Icon,
        title: 'Heading 2',
        line: '## ',
        placeholder: 'Heading',
    },
    {
        icon: Heading03Icon,
        title: 'Heading 3',
        line: '### ',
        placeholder: 'Heading',
    },
    {
        icon: CodeIcon,
        title: 'Inline code',
        wrap: ['`', '`'],
        placeholder: 'code',
    },
    {
        icon: FileCodeIcon,
        title: 'Code block',
        block: '```\n',
        placeholder: 'code',
    },
    {
        icon: QuoteUpIcon,
        title: 'Blockquote',
        line: '> ',
        placeholder: 'quote',
    },
    { icon: MinusSignIcon, title: 'Divider', insert: '\n\n---\n\n' },
    {
        icon: Link02Icon,
        title: 'Link',
        wrap: ['[', '](url)'],
        placeholder: 'link text',
    },
]

type MdxAction = {
    icon: IconSvgObject
    iconColor?: string
    title: string
    snippet: string
    group: string
}

// MDX component snippet actions — each inserts a ready-to-use JSX snippet
const MDX_ACTIONS: MdxAction[] = [
    // Callout variants
    {
        group: 'callout',
        icon: InformationCircleIcon,
        iconColor: '#5b8dd9',
        title: 'Callout: info',
        snippet: '\n<Callout type="info">\nYour info here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: Alert02Icon,
        iconColor: '#d9a84e',
        title: 'Callout: warning',
        snippet: '\n<Callout type="warning">\nYour warning here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: CancelCircleIcon,
        iconColor: '#c07070',
        title: 'Callout: error',
        snippet: '\n<Callout type="error">\nYour error here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: CheckmarkCircle02Icon,
        iconColor: '#6db87a',
        title: 'Callout: success',
        snippet: '\n<Callout type="success">\nYour success here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: StarIcon,
        iconColor: '#c4aa7e',
        title: 'Callout: important',
        snippet: '\n<Callout type="important">\nYour note here.\n</Callout>\n',
    },
    // Button variants
    {
        group: 'button',
        icon: Cursor02Icon,
        title: 'Button: primary',
        snippet: '\n<Button variant="primary">Label</Button>\n',
    },
    {
        group: 'button',
        icon: SquareIcon,
        title: 'Button: secondary',
        snippet: '\n<Button variant="secondary">Label</Button>\n',
    },
    {
        group: 'button',
        icon: DashedLine01Icon,
        title: 'Button: outline',
        snippet: '\n<Button variant="outline">Label</Button>\n',
    },
    {
        group: 'quote',
        icon: QuoteDownIcon,
        title: 'Blockquote: accent',
        snippet:
            '\n<Blockquote model="accent">\nQuote text here.\n</Blockquote>\n',
    },
    {
        group: 'quote',
        icon: Message01Icon,
        title: 'Blockquote: bordered',
        snippet:
            '\n<Blockquote model="bordered">\nQuote text here.\n</Blockquote>\n',
    },
    {
        group: 'quote',
        icon: AlignLeftIcon,
        title: 'Blockquote: minimal',
        snippet:
            '\n<Blockquote model="minimal">\nQuote text here.\n</Blockquote>\n',
    },
    // Mark highlights
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: '#c9a84e',
        title: 'Mark: yellow',
        snippet: '<mark color="yellow">highlighted</mark>',
    },
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: '#6db87a',
        title: 'Mark: green',
        snippet: '<mark color="green">highlighted</mark>',
    },
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: '#c07070',
        title: 'Mark: red',
        snippet: '<mark color="red">highlighted</mark>',
    },
    // Hand-drawn circle & wavy underline
    ...(['yellow', 'green', 'red'] as const).flatMap((color) => {
        const iconColor = {
            yellow: '#c9a84e',
            green: '#6db87a',
            red: '#c07070',
        }[color]
        return [
            {
                group: 'circle',
                icon: CircleIcon,
                iconColor,
                title: `Circle: ${color}`,
                snippet: `<Circle color="${color}">circled</Circle>`,
            },
            {
                group: 'underline',
                icon: TextUnderlineIcon,
                iconColor,
                title: `Underline: ${color}`,
                snippet: `<Underline color="${color}">underlined</Underline>`,
            },
        ]
    }),
    // Annotation: note + arrow (color x side; line length defaults to auto)
    ...(['accent', 'yellow', 'green', 'red'] as const).flatMap((color) => {
        const iconColor = {
            accent: '#c4aa7e',
            yellow: '#c9a84e',
            green: '#6db87a',
            red: '#c07070',
        }[color]
        return (['left', 'right'] as const).map((position) => ({
            group: 'annotation',
            icon: position === 'left' ? ArrowLeft02Icon : ArrowRight02Icon,
            iconColor,
            title: `Annotation: ${color}, ${position}`,
            snippet: `<Annotation note="your note" color="${color}" position="${position}" line="auto">annotated</Annotation>`,
        }))
    }),
    // TagUser
    {
        group: 'tag',
        icon: Tag01Icon,
        title: 'TagUser',
        snippet: '<TagUser>username</TagUser>',
    },
    // Citation
    {
        group: 'cite',
        icon: BookBookmark01Icon,
        iconColor: '#c4aa7e',
        title: 'Citation: in-text reference pointer (<Cite />)',
        snippet: '<Cite />',
    },
]

// Shared icon-button styling for toolbars (hover via CSS, not JS)
// Minimum 32px hit area for thumb reach; enable keyboard focus ring
const iconBtnClass =
    'flex min-h-[32px] min-w-[32px] items-center justify-center cursor-pointer bg-transparent border border-transparent rounded-[3px] ' +
    'text-text-muted transition-[color,border-color,background-color] duration-100 ' +
    'hover:text-accent hover:border-line hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60'

const tabBtnClass =
    'cursor-pointer bg-transparent border-0 border-b-2 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors duration-150'

function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

/** Shared preview pane for both inline and focus modes. */
function Preview({
    value,
    className = '',
}: {
    value: string
    className?: string
}) {
    if (!value.trim()) {
        return (
            <span className="font-mono text-xs text-text-dim">
                Nothing to preview yet.
            </span>
        )
    }
    return (
        <div
            className={`journal-article-body ${className}`}
            style={
                {
                    '--article-ink': '#ddd4c9',
                    '--article-ink-soft': '#b0a598',
                    '--article-ink-muted': '#7a6e65',
                    '--article-line': '#2c261f',
                    '--article-accent': '#c4aa7e',
                } as React.CSSProperties
            }
        >
            <MdxPreview source={value} />
        </div>
    )
}

/** Top bar: tab switcher + image upload. Right slot varies by context. */
function EditorHeader({
    tab,
    onTabChange,
    isUploading,
    onUploadOpen,
    onPickerOpen,
    rightSlot,
}: {
    tab: 'write' | 'preview'
    onTabChange: (t: 'write' | 'preview') => void
    isUploading: boolean
    onUploadOpen: () => void
    onPickerOpen?: () => void
    rightSlot?: React.ReactNode
}) {
    return (
        <div className="flex items-center border-b border-line bg-bg">
            {(['write', 'preview'] as const).map((t) => (
                <button
                    key={t}
                    type="button"
                    onClick={() => onTabChange(t)}
                    className={`${tabBtnClass} px-4 py-2 ${tab === t ? 'text-accent border-accent' : 'text-text-dim border-transparent'}`}
                >
                    {t}
                </button>
            ))}
            <button
                type="button"
                onClick={onUploadOpen}
                disabled={isUploading}
                title={isUploading ? 'Uploading...' : 'Upload image'}
                className="flex items-center gap-[5px] cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2.5 py-2 font-mono text-[9px] tracking-[0.08em] uppercase text-text-dim transition-colors duration-150 hover:text-text-mid disabled:opacity-50"
            >
                <HugeiconsIcon icon={ImageUploadIcon} size={13} />
                {isUploading ? 'uploading...' : ''}
            </button>
            {onPickerOpen && (
                <button
                    type="button"
                    onClick={onPickerOpen}
                    title="Select from uploaded images"
                    className="flex items-center gap-[5px] cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2.5 py-2 font-mono text-[9px] tracking-[0.08em] uppercase text-text-dim transition-colors duration-150 hover:text-text-mid"
                >
                    <HugeiconsIcon icon={Image01Icon} size={13} />
                    pick
                </button>
            )}
            {rightSlot}
        </div>
    )
}

/** Markdown toolbar + MDX component toolbar. Shared by inline and focus modes. */
function FormattingToolbar({
    textareaRef,
    savedSelectionRef,
    onAction,
    onMdxAction,
    className = '',
}: {
    textareaRef: React.RefObject<HTMLTextAreaElement | null>
    savedSelectionRef: React.RefObject<{ start: number; end: number } | null>
    onAction: (action: (typeof TOOLBAR_ACTIONS)[number]) => void
    onMdxAction: (action: MdxAction) => void
    className?: string
}) {
    const saveSelection = () => {
        const ta = textareaRef.current
        if (ta)
            savedSelectionRef.current = {
                start: ta.selectionStart,
                end: ta.selectionEnd,
            }
    }
    return (
        <>
            {/* Formatting toolbar: horizontally scrollable on mobile so every
                button stays reachable without wrapping into a wall. */}
            <div
                className={`flex overflow-x-auto flex-nowrap items-center gap-px border-b border-line bg-bg px-2 py-1.5 md:flex-wrap md:overflow-visible ${className}`}
            >
                {TOOLBAR_ACTIONS.map((action, i) => {
                    const Icon = action.icon
                    return (
                        <button
                            key={i}
                            type="button"
                            title={action.title}
                            onClick={() => onAction(action)}
                            className={`${iconBtnClass} shrink-0 p-2`}
                        >
                            <HugeiconsIcon icon={Icon} size={14} />
                        </button>
                    )
                })}
            </div>
            <div
                className={`flex overflow-x-auto flex-nowrap items-center gap-px border-b border-line bg-bg px-2 py-1 md:flex-wrap md:overflow-visible ${className}`}
            >
                <span className="shrink-0 pr-1.5 font-mono text-[8px] tracking-[0.12em] uppercase text-line">
                    mdx
                </span>
                {[
                    'callout',
                    'button',
                    'quote',
                    'mark',
                    'circle',
                    'underline',
                    'annotation',
                    'tag',
                    'cite',
                ].map((group) => (
                    <span
                        key={group}
                        className="mr-1.5 flex shrink-0 items-center gap-px"
                    >
                        {MDX_ACTIONS.filter((a) => a.group === group).map(
                            (action, i) => {
                                const Icon = action.icon
                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        title={action.title}
                                        onMouseDown={saveSelection}
                                        onClick={() => onMdxAction(action)}
                                        className={`${iconBtnClass} shrink-0 p-2 opacity-60 hover:opacity-100`}
                                        style={
                                            action.iconColor
                                                ? {
                                                      color: action.iconColor,
                                                  }
                                                : undefined
                                        }
                                    >
                                        <HugeiconsIcon icon={Icon} size={14} />
                                    </button>
                                )
                            }
                        )}
                        <span className="mx-1 inline-block h-2.5 w-px shrink-0 bg-line" />
                    </span>
                ))}
            </div>
        </>
    )
}

export default function MarkdownEditor({
    value,
    onChange,
    rows = 24,
    required,
    placeholder,
    autoSaveKey,
    previewToolbar = false,
}: MarkdownEditorProps) {
    const [tab, setTab] = useState<'write' | 'preview'>('write')
    const [isFocusMode, setIsFocusMode] = useState(false)
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const [isPickerOpen, setIsPickerOpen] = useState(false)
    const [dbImages, setDbImages] = useState<
        { id: string; url: string; filename: string }[]
    >([])
    const [pickerLoading, setPickerLoading] = useState(false)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    // Preserve selection when toolbar buttons steal focus from the textarea
    const savedSelectionRef = useRef<{ start: number; end: number } | null>(
        null
    )
    // ── Preview select-to-format (pilot) ─────────────────────────────────────
    const [previewSel, setPreviewSel] = useState<PreviewSelection | null>(null)
    const inlinePreviewWrapRef = useRef<HTMLDivElement | null>(null)
    const focusPreviewWrapRef = useRef<HTMLDivElement | null>(null)

    const handlePreviewPointerUp = useCallback(
        (wrapRef: React.RefObject<HTMLDivElement | null>) => () => {
            if (!previewToolbar) return
            // Selection isn't updated synchronously on mouseup/touchend.
            requestAnimationFrame(() => {
                const wrap = wrapRef.current
                if (!wrap) return
                setPreviewSel(readPreviewSelection(wrap))
            })
        },
        [previewToolbar]
    )

    // Stale anchors: dismiss when the tab, source, or focus mode changes.
    useEffect(() => {
        setPreviewSel(null)
    }, [tab, value, isFocusMode])

    useEffect(() => {
        if (!previewSel) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setPreviewSel(null)
        }
        const onDown = (e: MouseEvent) => {
            if (!(e.target as HTMLElement).closest?.('[data-preview-wrap]'))
                setPreviewSel(null)
        }
        window.addEventListener('keydown', onKey)
        document.addEventListener('mousedown', onDown)
        return () => {
            window.removeEventListener('keydown', onKey)
            document.removeEventListener('mousedown', onDown)
        }
    }, [previewSel])

    // ── Autosave to localStorage ─────────────────────────────────────────────
    type AutoSaveStatus = 'idle' | 'pending' | 'saved'
    const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>('idle')
    const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const autoSaveKeyResolved =
        typeof window !== 'undefined'
            ? `md-autosave:${autoSaveKey ?? window.location.pathname}`
            : null

    // Trigger autosave whenever value changes
    useEffect(() => {
        if (!autoSaveKeyResolved) return
        setAutoSaveStatus('pending')
        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = setTimeout(() => {
            try {
                localStorage.setItem(
                    autoSaveKeyResolved,
                    JSON.stringify({ value, savedAt: Date.now() })
                )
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
    const historyRef = useRef<string[]>([value])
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
        if (history[idx] === val) return // no change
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

    // Splice open + selected + close into the matching source block.
    // Falls back to a whole-value search when the anchor can't be mapped
    // (e.g. text inside custom component roots). No-ops rather than corrupt.
    const applyPreviewFormat = useCallback(
        (action: PreviewFormatAction) => {
            const sel = previewSel
            setPreviewSel(null)
            if (!sel) return
            let next: string | null = null
            const blocks = splitMarkdownBlocks(value)
            const block =
                sel.blockIndex >= 0 && sel.blockIndex < blocks.length
                    ? blocks[sel.blockIndex]
                    : null
            if (block && block.kind !== 'code') {
                const wrapped = wrapFirstOccurrence(
                    block.text,
                    sel.text,
                    action.open,
                    action.close
                )
                if (wrapped)
                    next =
                        value.slice(0, block.start) +
                        wrapped +
                        value.slice(block.end)
            }
            if (!next) {
                const wrapped = wrapFirstOccurrence(
                    value,
                    sel.text,
                    action.open,
                    action.close
                )
                if (wrapped) next = wrapped
            }
            if (!next) return
            commitHistory(value)
            onChange(next)
            scheduleHistoryPush(next)
        },
        [previewSel, value, onChange, commitHistory, scheduleHistoryPush]
    )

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

    const insertAtCursor = useCallback(
        (snippet: string) => {
            const textarea = textareaRef.current
            if (!textarea) {
                const suffix = value.endsWith('\n') ? '' : '\n'
                const next = `${value}${suffix}${snippet}\n`
                commitHistory(value)
                onChange(next)
                scheduleHistoryPush(next)
                return
            }
            commitHistory(value)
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
        },
        [value, onChange, commitHistory, scheduleHistoryPush]
    )

    // Build the snippet for an MDX action, injecting selected text when available
    const insertMdxAction = useCallback(
        (action: MdxAction) => {
            const textarea = textareaRef.current
            // Use the saved selection (set onMouseDown) so we capture it before blur
            const sel = savedSelectionRef.current
            const start = sel?.start ?? textarea?.selectionStart ?? value.length
            const end = sel?.end ?? textarea?.selectionEnd ?? value.length
            const selected = value.slice(start, end).trim()

            let snippet = action.snippet

            if (selected) {
                if (action.group === 'mark') {
                    snippet = snippet.replace(
                        />([^<]+)<\/mark>/,
                        `>${selected}</mark>`
                    )
                } else if (
                    action.group === 'circle' ||
                    action.group === 'underline' ||
                    action.group === 'annotation'
                ) {
                    snippet = snippet.replace(
                        />([^<]+)(<\/\w+>)/,
                        `>${selected}$2`
                    )
                } else if (action.group === 'tag') {
                    snippet = snippet.replace(
                        />([^<]+)<\/TagUser>/,
                        `>${selected}</TagUser>`
                    )
                } else if (action.group === 'callout') {
                    snippet = snippet.replace(
                        /\n[^\n]+\n(<\/Callout>)/,
                        `\n${selected}\n$1`
                    )
                } else if (action.group === 'quote') {
                    snippet = snippet.replace(
                        /\n[^\n]+\n(<\/[Bb]lockquote>)/,
                        `\n${selected}\n$1`
                    )
                } else if (action.group === 'button') {
                    snippet = snippet.replace(
                        />([^<]+)(<\/Button>)/,
                        `>${selected}$2`
                    )
                } else if (action.group === 'cite') {
                    snippet = `<Cite>${selected}</Cite>`
                }
            }

            commitHistory(value)
            const before = value.slice(0, start)
            const after = value.slice(end)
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
        },
        [value, onChange, commitHistory, scheduleHistoryPush]
    )

    const applyToolbarAction = useCallback(
        (action: (typeof TOOLBAR_ACTIONS)[number]) => {
            const textarea = textareaRef.current
            if (!textarea) return

            commitHistory(value)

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
                    textarea.setSelectionRange(
                        start + open.length,
                        start + open.length + text.length
                    )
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
                        textarea.setSelectionRange(
                            start + action.line!.length,
                            end + action.line!.length
                        )
                    })
                }
                return
            }

            if (action.block) {
                const text = selected || action.placeholder || ''
                const snippet = `${action.block}${text}\n\`\`\``
                insertAtCursor(snippet)
            }
        },
        [value, onChange, insertAtCursor, commitHistory, scheduleHistoryPush]
    )

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            const mod = e.ctrlKey || e.metaKey
            if (!mod) return
            const key = e.key.toLowerCase()
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault()
                undo()
                return
            }
            if (key === 'y' || (key === 'z' && e.shiftKey)) {
                e.preventDefault()
                redo()
                return
            }
            // Formatting shortcuts (standard editor keys)
            if (key === 'x' && e.shiftKey) {
                e.preventDefault()
                const a = TOOLBAR_ACTIONS.find(
                    (x) => x.title === 'Strikethrough'
                )
                if (a) applyToolbarAction(a)
                return
            }
            if (key === 'b') {
                e.preventDefault()
                const a = TOOLBAR_ACTIONS.find((x) => x.title === 'Bold')
                if (a) applyToolbarAction(a)
                return
            }
            if (key === 'i') {
                e.preventDefault()
                const a = TOOLBAR_ACTIONS.find((x) => x.title === 'Italic')
                if (a) applyToolbarAction(a)
                return
            }
            if (key === 'k') {
                e.preventDefault()
                const a = TOOLBAR_ACTIONS.find((x) => x.title === 'Link')
                if (a) applyToolbarAction(a)
                return
            }
        },
        [undo, redo, applyToolbarAction]
    )

    const uploadImage = async (file: File) => {
        setIsUploadingImage(true)
        setUploadError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const response = await fetch('/api/images', {
                method: 'POST',
                body: formData,
            })
            const payload = await response.json()
            if (!response.ok)
                throw new Error(payload?.error || 'Failed to upload image')
            insertAtCursor(`\n\n![${file.name}](${payload.url})\n\n`)
        } catch (error) {
            setUploadError(
                error instanceof Error ? error.message : 'Unknown upload error'
            )
        } finally {
            setIsUploadingImage(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (file) uploadImage(file)
    }

    const openImagePicker = async () => {
        setIsPickerOpen(true)
        setPickerLoading(true)
        try {
            const res = await fetch('/api/images')
            const payload = await res.json()
            const images = (payload?.images || []) as {
                id: string
                url?: string
                filename?: string
                contentType?: string
                uploadDate?: string
            }[]
            setDbImages(
                images.map((img) => ({
                    id: img.id,
                    url: `/api/images/${img.id}`,
                    filename: img.filename || `image-${img.id}`,
                }))
            )
        } catch {
            setDbImages([])
        } finally {
            setPickerLoading(false)
        }
    }

    const selectDatabaseImage = (img: {
        id: string
        url: string
        filename: string
    }) => {
        insertAtCursor(`\n\n![${img.filename}](${img.url})\n\n`)
        setIsPickerOpen(false)
    }

    const wc = wordCount(value)
    const charCount = value.length

    const editorProps = {
        textareaRef,
        savedSelectionRef,
        onAction: applyToolbarAction,
        onMdxAction: insertMdxAction,
    }

    return (
        <>
            <div className="flex flex-col border border-line bg-bg-card">
                <EditorHeader
                    tab={tab}
                    onTabChange={setTab}
                    isUploading={isUploadingImage}
                    onUploadOpen={() => fileInputRef.current?.click()}
                    onPickerOpen={() => openImagePicker()}
                    rightSlot={
                        <div className="ml-auto flex items-center gap-0 pr-1">
                            <span className="pr-3 font-mono text-[9px] tracking-[0.08em] text-line">
                                markdown
                            </span>
                            <button
                                type="button"
                                title="Focus mode (Esc to exit)"
                                onClick={() => setIsFocusMode(true)}
                                className="mr-1 flex items-center cursor-pointer border border-line rounded-[3px] bg-transparent p-1.5 text-text-dim transition-colors duration-150 hover:border-accent hover:text-accent"
                            >
                                <HugeiconsIcon
                                    icon={Maximize01Icon}
                                    size={12}
                                />
                            </button>
                        </div>
                    }
                />

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                />

                {tab === 'write' && (
                    <>
                        <FormattingToolbar {...editorProps} />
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
                            className="block w-full resize-y border-0 bg-transparent p-4 font-body text-base leading-[1.75] text-text-main caret-accent outline-none md:text-[0.9rem]"
                        />
                    </>
                )}

                {tab === 'preview' && (
                    <div
                        ref={inlinePreviewWrapRef}
                        data-preview-wrap
                        onMouseUp={handlePreviewPointerUp(inlinePreviewWrapRef)}
                        onTouchEnd={handlePreviewPointerUp(
                            inlinePreviewWrapRef
                        )}
                        onScrollCapture={() => setPreviewSel(null)}
                        className="relative overflow-x-auto px-10 py-5 sm:px-14"
                        style={{ minHeight: `${rows * 1.5}rem` }}
                    >
                        <Preview value={value} />
                        {previewToolbar && previewSel && (
                            <PreviewSelectionToolbar
                                top={previewSel.top}
                                left={previewSel.left}
                                below={previewSel.below}
                                onPick={applyPreviewFormat}
                            />
                        )}
                    </div>
                )}

                {uploadError && (
                    <p className="mx-4 my-2 font-mono text-[11px] text-danger">
                        {uploadError}
                    </p>
                )}

                {/* Status bar */}
                <div className="flex items-center gap-4 border-t border-line bg-bg px-3 py-[5px]">
                    <span className="font-mono text-[9px] tracking-[0.1em] text-text-dim">
                        {wc} {wc === 1 ? 'word' : 'words'}
                    </span>
                    <span className="font-mono text-[9px] tracking-[0.1em] text-line">
                        {charCount} chars
                    </span>
                    {autoSaveStatus !== 'idle' && (
                        <span
                            className={`ml-auto flex items-center gap-[5px] font-mono text-[9px] tracking-[0.08em] transition-colors duration-[400ms] ${autoSaveStatus === 'saved' ? 'text-[#6db87a]' : 'text-text-muted'}`}
                        >
                            <span
                                className={`inline-block h-[5px] w-[5px] rounded-full transition-colors duration-[400ms] ${autoSaveStatus === 'saved' ? 'bg-[#6db87a]' : 'bg-text-dim'}`}
                            />
                            {autoSaveStatus === 'saved'
                                ? 'autosaved'
                                : 'saving...'}
                        </span>
                    )}
                </div>
            </div>

            {/* Image picker modal */}
            {isPickerOpen && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50"
                    onClick={() => setIsPickerOpen(false)}
                >
                    <div
                        className="relative max-h-[80vh] w-[90vw] max-w-[640px] overflow-y-auto rounded border border-line bg-bg-card p-5 shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="font-mono text-[11px] tracking-[0.1em] uppercase text-text-main">
                                Select uploaded image
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsPickerOpen(false)}
                                className="text-text-dim hover:text-text-main"
                                title="Close"
                            >
                                <HugeiconsIcon
                                    icon={CancelCircleIcon}
                                    size={16}
                                />
                            </button>
                        </div>
                        {pickerLoading ? (
                            <p className="font-mono text-xs text-text-dim">
                                Loading images...
                            </p>
                        ) : dbImages.length === 0 ? (
                            <p className="font-mono text-xs text-text-dim">
                                No uploaded images found.
                            </p>
                        ) : (
                            <div className="grid grid-cols-3 gap-3">
                                {dbImages.map((img) => (
                                    <button
                                        key={img.id}
                                        type="button"
                                        onClick={() => selectDatabaseImage(img)}
                                        className="group flex flex-col items-center gap-2 rounded border border-line bg-bg p-3 text-center transition-colors hover:border-accent hover:bg-bg-hover"
                                        title={img.filename}
                                    >
                                        <img
                                            src={img.url}
                                            alt={img.filename}
                                            className="h-20 w-full rounded object-cover border border-line"
                                            loading="lazy"
                                        />
                                        <span className="block w-full truncate font-mono text-[9px] text-text-mid">
                                            {img.filename}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Focus mode overlay — rendered via portal */}
            {isFocusMode &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[9999] flex flex-col bg-bg">
                        <EditorHeader
                            tab={tab}
                            onTabChange={setTab}
                            isUploading={isUploadingImage}
                            onUploadOpen={() => fileInputRef.current?.click()}
                            onPickerOpen={() => openImagePicker()}
                            rightSlot={
                                <>
                                    <div className="flex-1" />
                                    <span className="mr-4 font-mono text-[9px] tracking-[0.1em] text-line">
                                        {wc} words · {charCount} chars
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setIsFocusMode(false)}
                                        title="Exit focus mode (Esc)"
                                        className="flex items-center cursor-pointer border border-line rounded-[3px] bg-transparent p-1.5 text-text-dim transition-colors duration-150 hover:border-accent hover:text-accent"
                                    >
                                        <HugeiconsIcon
                                            icon={Minimize01Icon}
                                            size={12}
                                        />
                                    </button>
                                </>
                            }
                        />
                        {tab === 'write' && (
                            <>
                                <FormattingToolbar
                                    {...editorProps}
                                    className="shrink-0 px-5"
                                />
                                <div className="flex flex-1 justify-center overflow-auto">
                                    <textarea
                                        ref={textareaRef}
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
                                        className="h-full w-full max-w-[740px] resize-none border-0 bg-transparent px-8 py-12 font-body text-base leading-[1.85] text-text-main caret-accent outline-none"
                                    />
                                </div>
                            </>
                        )}
                        {tab === 'preview' && (
                            <div className="flex flex-1 justify-center overflow-auto">
                                {/* Extra side pad so annotation arrows can overrun the measure */}
                                <div
                                    ref={focusPreviewWrapRef}
                                    data-preview-wrap
                                    onMouseUp={handlePreviewPointerUp(
                                        focusPreviewWrapRef
                                    )}
                                    onTouchEnd={handlePreviewPointerUp(
                                        focusPreviewWrapRef
                                    )}
                                    onScrollCapture={() => setPreviewSel(null)}
                                    className="relative w-full max-w-[740px] px-16 py-12 sm:px-20"
                                >
                                    <Preview value={value} />
                                    {previewToolbar && previewSel && (
                                        <PreviewSelectionToolbar
                                            top={previewSel.top}
                                            left={previewSel.left}
                                            below={previewSel.below}
                                            onPick={applyPreviewFormat}
                                        />
                                    )}
                                </div>
                            </div>
                        )}
                        {uploadError && (
                            <p className="mx-6 my-2 font-mono text-[11px] text-danger">
                                {uploadError}
                            </p>
                        )}
                    </div>,
                    document.body
                )}
        </>
    )
}
