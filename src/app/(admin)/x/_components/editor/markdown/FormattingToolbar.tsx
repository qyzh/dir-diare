import { HugeiconsIcon } from '@hugeicons/react'
import {
    MDX_ACTIONS,
    MDX_GROUPS,
    TOOLBAR_ACTIONS,
    type MdxAction,
    type ToolbarAction,
} from './editorActions'

// Shared icon-button styling for toolbars (hover via CSS, not JS)
// Minimum 32px hit area for thumb reach; enable keyboard focus ring
const iconBtnClass =
    'flex min-h-[32px] min-w-[32px] pointer-coarse:min-h-11 pointer-coarse:min-w-11 items-center justify-center cursor-pointer bg-transparent border border-transparent rounded-[3px] ' +
    'text-text-muted transition-[color,border-color,background-color] duration-100 ' +
    'hover:text-accent hover:border-line hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60'

export interface ToolbarHandlers {
    onAction: (action: ToolbarAction) => void
    onMdxAction: (action: MdxAction) => void
    /** Pressed before an MDX button takes focus, so the selection can be kept. */
    onMdxPress: () => void
}

/** Markdown toolbar + MDX component toolbar. Shared by inline and focus modes. */
export default function FormattingToolbar({
    onAction,
    onMdxAction,
    onMdxPress,
    className = '',
}: ToolbarHandlers & { className?: string }) {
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
                <span className="shrink-0 pr-1.5 font-mono text-[8px] text-line">
                    mdx
                </span>
                {MDX_GROUPS.map((group) => (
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
                                        onMouseDown={onMdxPress}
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
