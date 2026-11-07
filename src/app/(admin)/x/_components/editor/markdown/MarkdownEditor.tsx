'use client'

import {
    type ChangeEvent,
    type KeyboardEvent,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react'
import { createPortal } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { Maximize01Icon, Minimize01Icon } from '@hugeicons/core-free-icons'
import { uploadImageFile } from '@/lib/client/admin-api'
import { wordCount } from '@/lib/shared/text-stats'
import {
    TOOLBAR_ACTIONS,
    type MdxAction,
    type ToolbarAction,
} from './editorActions'
import DraftRestoreBanner from './DraftRestoreBanner'
import EditorHeader from './EditorHeader'
import EditorSurface, { type EditorTab } from './EditorSurface'
import ImagePickerDialog from './ImagePickerDialog'
import {
    appendText,
    applyMdxAction,
    applyToolbarAction,
    insertText,
    shortcutCommand,
    type TextSelection,
} from './textEdits'
import { useDraftAutosave } from './useDraftAutosave'
import { useEditHistory } from './useEditHistory'
import { useImagePicker } from './useImagePicker'

interface MarkdownEditorProps {
    value: string
    onChange: (value: string) => void
    rows?: number
    required?: boolean
    placeholder?: string
    /**
     * Keeps an unsaved draft under this key (`posts:new`, `posts:<slug>`) and
     * offers it back next time. No key, no drafts.
     */
    draftKey?: string
}

const selectionOf = (ta: HTMLTextAreaElement): TextSelection => ({
    start: ta.selectionStart,
    end: ta.selectionEnd,
})

/** Puts focus and the selection back after React re-renders the text. */
function restoreSelection(ta: HTMLTextAreaElement, selection: TextSelection) {
    requestAnimationFrame(() => {
        ta.focus()
        ta.setSelectionRange(selection.start, selection.end)
    })
}

export default function MarkdownEditor({
    value,
    onChange,
    rows = 24,
    required,
    placeholder,
    draftKey,
}: MarkdownEditorProps) {
    const [tab, setTab] = useState<EditorTab>('write')
    const [isFocusMode, setIsFocusMode] = useState(false)
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    // MDX buttons take focus from the textarea, so keep the selection first.
    const savedSelection = useRef<TextSelection | null>(null)
    const history = useEditHistory(value, onChange)
    const drafts = useDraftAutosave(value, draftKey)
    const autoSaveStatus = drafts.status
    const picker = useImagePicker()

    useEffect(() => {
        if (!isFocusMode) return
        const onKey = (e: globalThis.KeyboardEvent) => {
            if (e.key === 'Escape') setIsFocusMode(false)
        }
        window.addEventListener('keydown', onKey)
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', onKey)
            document.body.style.overflow = ''
        }
    }, [isFocusMode])

    /** Records the current text, shows the edit and groups it for undo. */
    const commitEdit = useCallback(
        (next: string) => {
            history.commit(value)
            onChange(next)
            history.schedule(next)
        },
        [history, value, onChange]
    )

    const insertAtCursor = useCallback(
        (snippet: string) => {
            const ta = textareaRef.current
            if (!ta) {
                commitEdit(appendText(value, snippet))
                return
            }
            const edit = insertText(value, selectionOf(ta), snippet)
            commitEdit(edit.text)
            setTab('write')
            restoreSelection(ta, edit.selection)
        },
        [value, commitEdit]
    )

    const onMdxAction = useCallback(
        (action: MdxAction) => {
            const ta = textareaRef.current
            const saved = savedSelection.current
            const edit = applyMdxAction(
                value,
                {
                    start: saved?.start ?? ta?.selectionStart ?? value.length,
                    end: saved?.end ?? ta?.selectionEnd ?? value.length,
                },
                action
            )
            commitEdit(edit.text)
            savedSelection.current = null
            setTab('write')
            if (ta) restoreSelection(ta, edit.selection)
        },
        [value, commitEdit]
    )

    const onAction = useCallback(
        (action: ToolbarAction) => {
            const ta = textareaRef.current
            if (!ta) return
            const edit = applyToolbarAction(value, selectionOf(ta), action)
            commitEdit(edit.text)
            restoreSelection(ta, edit.selection)
        },
        [value, commitEdit]
    )

    const onMdxPress = useCallback(() => {
        const ta = textareaRef.current
        if (ta) savedSelection.current = selectionOf(ta)
    }, [])

    const onKeyDown = useCallback(
        (e: KeyboardEvent<HTMLTextAreaElement>) => {
            const command = shortcutCommand(e.key, {
                mod: e.ctrlKey || e.metaKey,
                shift: e.shiftKey,
            })
            if (!command) return
            e.preventDefault()
            if (command === 'undo') history.undo()
            else if (command === 'redo') history.redo()
            else {
                const action = TOOLBAR_ACTIONS.find((a) => a.id === command)
                if (action) onAction(action)
            }
        },
        [history, onAction]
    )

    const onTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        history.track(e.target.value)
        onChange(e.target.value)
    }

    const uploadImage = async (file: File) => {
        setIsUploadingImage(true)
        setUploadError(null)
        try {
            const { url } = await uploadImageFile(file)
            insertAtCursor(`\n\n![${file.name}](${url})\n\n`)
        } catch (error) {
            setUploadError(
                error instanceof Error ? error.message : 'Unknown upload error'
            )
        } finally {
            setIsUploadingImage(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const wc = wordCount(value)
    const charCount = value.length

    const header = (rightSlot: React.ReactNode) => (
        <EditorHeader
            tab={tab}
            onTabChange={setTab}
            isUploading={isUploadingImage}
            onUploadOpen={() => fileInputRef.current?.click()}
            onPickerOpen={() => void picker.open()}
            rightSlot={rightSlot}
        />
    )

    const surface = (variant: 'inline' | 'focus') => (
        <EditorSurface
            variant={variant}
            tab={tab}
            value={value}
            // Only the visible textarea owns the ref; sharing it would leave
            // the ref empty after focus mode closes.
            textareaRef={
                (variant === 'focus') === isFocusMode ? textareaRef : undefined
            }
            onTextChange={onTextChange}
            onKeyDown={onKeyDown}
            rows={rows}
            required={required}
            placeholder={placeholder}
            onAction={onAction}
            onMdxAction={onMdxAction}
            onMdxPress={onMdxPress}
        />
    )

    return (
        <>
            <div className="flex flex-col border border-line bg-bg-card">
                {header(
                    <div className="ml-auto flex items-center gap-0 pr-1">
                        <span className="pr-3 font-mono text-[9px] text-line">
                            markdown
                        </span>
                        <button
                            type="button"
                            title="Focus mode (Esc to exit)"
                            onClick={() => setIsFocusMode(true)}
                            className="mr-1 flex items-center cursor-pointer border border-line rounded-[3px] bg-transparent p-1.5 text-text-dim transition-colors duration-150 hover:border-accent hover:text-accent"
                        >
                            <HugeiconsIcon icon={Maximize01Icon} size={12} />
                        </button>
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void uploadImage(file)
                    }}
                    className="hidden"
                />

                {drafts.offer && (
                    <DraftRestoreBanner
                        draft={drafts.offer}
                        onRestore={() => {
                            const text = drafts.restore()
                            if (text !== null) commitEdit(text)
                        }}
                        onDiscard={drafts.discard}
                    />
                )}

                {surface('inline')}

                {uploadError && (
                    <p className="mx-4 my-2 font-mono text-[11px] text-danger">
                        {uploadError}
                    </p>
                )}

                {/* Status bar */}
                <div className="flex items-center gap-4 border-t border-line bg-bg px-3 py-[5px]">
                    <span className="font-mono text-[9px] text-text-dim">
                        {wc} {wc === 1 ? 'word' : 'words'}
                    </span>
                    <span className="font-mono text-[9px] text-line">
                        {charCount} chars
                    </span>
                    {autoSaveStatus !== 'idle' && (
                        <span
                            className={`ml-auto flex items-center gap-[5px] font-mono text-[9px] transition-colors duration-[400ms] ${autoSaveStatus === 'saved' ? 'text-success-bright' : 'text-text-muted'}`}
                        >
                            <span
                                className={`inline-block h-[5px] w-[5px] rounded-full transition-colors duration-[400ms] ${autoSaveStatus === 'saved' ? 'bg-success-bright' : 'bg-text-dim'}`}
                            />
                            {autoSaveStatus === 'saved'
                                ? 'draft kept'
                                : 'keeping draft…'}
                        </span>
                    )}
                </div>
            </div>

            {picker.isOpen && (
                <ImagePickerDialog
                    loading={picker.loading}
                    error={picker.error}
                    images={picker.images}
                    onRetry={() => void picker.open()}
                    onSelect={(img) => {
                        insertAtCursor(`\n\n![${img.filename}](${img.url})\n\n`)
                        picker.close()
                    }}
                    onClose={picker.close}
                />
            )}

            {isFocusMode &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[9999] flex flex-col bg-bg">
                        {header(
                            <>
                                <div className="flex-1" />
                                <span className="mr-4 font-mono text-[9px] text-line">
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
                        )}
                        {surface('focus')}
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
