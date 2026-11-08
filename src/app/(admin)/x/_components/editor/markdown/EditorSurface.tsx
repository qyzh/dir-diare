import type { ChangeEvent, KeyboardEvent, RefObject } from 'react'
import FormattingToolbar, { type ToolbarHandlers } from './FormattingToolbar'
import MarkdownPreview from './MarkdownPreview'

export type EditorTab = 'write' | 'preview'

interface EditorSurfaceProps extends ToolbarHandlers {
    /** Inline sits in the form; focus fills the screen. */
    variant: 'inline' | 'focus'
    tab: EditorTab
    value: string
    /** Given only to the surface the writer can see. */
    textareaRef?: RefObject<HTMLTextAreaElement | null>
    onTextChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
    onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
    rows: number
    required?: boolean
    placeholder?: string
}

/** The toolbar and textarea while writing, or the rendered preview. */
export default function EditorSurface({
    variant,
    tab,
    value,
    textareaRef,
    onTextChange,
    onKeyDown,
    rows,
    required,
    placeholder,
    ...toolbar
}: EditorSurfaceProps) {
    const isFocus = variant === 'focus'

    if (tab === 'preview') {
        return isFocus ? (
            <div className="flex flex-1 justify-center overflow-auto">
                {/* Extra side pad so annotation arrows can overrun the measure */}
                <div className="w-full max-w-[740px] px-16 py-12 sm:px-20">
                    <MarkdownPreview value={value} />
                </div>
            </div>
        ) : (
            <div
                className="overflow-x-auto px-10 py-5 sm:px-14"
                style={{ minHeight: `${rows * 1.5}rem` }}
            >
                <MarkdownPreview value={value} />
            </div>
        )
    }

    const textarea = (
        <textarea
            ref={textareaRef}
            autoFocus={isFocus}
            value={value}
            onChange={onTextChange}
            onKeyDown={onKeyDown}
            rows={isFocus ? undefined : rows}
            required={required}
            placeholder={placeholder}
            className={
                isFocus
                    ? 'h-full w-full max-w-[740px] resize-none border-0 bg-transparent px-8 py-12 font-body text-base leading-[1.85] text-text-main caret-accent outline-none'
                    : 'block w-full resize-y border-0 bg-transparent p-4 font-body text-base leading-[1.75] text-text-main caret-accent outline-none md:text-[0.9rem]'
            }
        />
    )

    return (
        <>
            <FormattingToolbar
                {...toolbar}
                className={isFocus ? 'shrink-0 px-5' : ''}
            />
            {isFocus ? (
                <div className="flex flex-1 justify-center overflow-auto">
                    {textarea}
                </div>
            ) : (
                textarea
            )}
        </>
    )
}
