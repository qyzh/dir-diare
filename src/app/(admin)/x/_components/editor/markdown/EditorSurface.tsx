import type { ChangeEvent, KeyboardEvent, ReactNode, RefObject } from 'react'
import FormattingToolbar, { type ToolbarHandlers } from './FormattingToolbar'
import MarkdownPreview from './MarkdownPreview'

export type EditorTab = 'write' | 'preview'

interface EditorSurfaceProps extends ToolbarHandlers {
    /** Inline sits in the form; focus fills the screen. */
    variant: 'inline' | 'focus'
    tab: EditorTab
    /**
     * The tabs and image buttons. Shown above the toolbar, and pinned with it
     * in the inline variant.
     */
    header: ReactNode
    value: string
    /** Given only to the surface the writer can see. */
    textareaRef?: RefObject<HTMLTextAreaElement | null>
    onTextChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
    onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
    rows: number
    required?: boolean
    placeholder?: string
}

/**
 * The header and toolbar with the textarea while writing, or the header with
 * the rendered preview. Inline, the header and toolbar rows pin to the top of
 * the screen under the editor page's top bar while the editor is in view.
 */
export default function EditorSurface({
    variant,
    tab,
    header,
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

    // `top` follows the top bar, whose height EditorLayout publishes because
    // it wraps on narrow screens. z-20 keeps it under that bar (z-30). No
    // ancestor between here and the page may set overflow, or sticky stops
    // working without any error.
    const pinned = (content: ReactNode) =>
        isFocus ? (
            content
        ) : (
            <div className="sticky top-[var(--editor-bar-h,52px)] z-20 bg-bg">
                {content}
            </div>
        )

    if (tab === 'preview') {
        return (
            <>
                {pinned(header)}
                {isFocus ? (
                    <div className="flex flex-1 justify-center overflow-auto [container-type:inline-size]">
                        {/* The pane is the size container, so wide and full images break out to its edges. */}
                        {/* Extra side pad so annotation arrows can overrun the measure */}
                        <div className="w-full max-w-[740px] px-16 py-12 sm:px-20">
                            <MarkdownPreview value={value} />
                        </div>
                    </div>
                ) : (
                    <div
                        className="overflow-x-auto [container-type:inline-size]"
                        style={{ minHeight: `${rows * 1.5}rem` }}
                    >
                        <div className="px-10 py-5 sm:px-14">
                            <MarkdownPreview value={value} />
                        </div>
                    </div>
                )}
            </>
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
            {pinned(
                <>
                    {header}
                    <FormattingToolbar
                        {...toolbar}
                        className={isFocus ? 'shrink-0 px-5' : ''}
                    />
                </>
            )}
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
