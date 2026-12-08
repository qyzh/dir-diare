'use client'

import { HugeiconsIcon } from '@hugeicons/react'
import { Delete02Icon } from '@hugeicons/core-free-icons'

interface RowQuickActionsProps {
    onPublish?: () => void | Promise<void>
    onDraft?: () => void | Promise<void>
    onDownload?: () => void | Promise<void>
    onDelete?: () => void | Promise<void>
    disabled?: boolean
}

// Shared look; each button adds its own padding and hover colours, so no
// override has to fight another utility.
const buttonBase =
    'relative z-10 inline-flex h-8 pointer-coarse:h-11 cursor-pointer items-center border border-line bg-bg-card font-mono text-xs text-text-mid transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40'
const textButton = `${buttonBase} px-2.5 hover:border-text-muted hover:text-text-bright`

/**
 * Row-level actions. They show on hover and keyboard focus on desktop and
 * stay visible on touch screens. Opening the row to edit is the row's own
 * link, so there is no separate edit button.
 */
export default function RowQuickActions({
    onPublish,
    onDraft,
    onDownload,
    onDelete,
    disabled = false,
}: RowQuickActionsProps) {
    return (
        <div className="flex flex-wrap items-center gap-1.5 lg:pointer-events-none lg:opacity-0 lg:transition-opacity lg:duration-150 lg:group-focus-within:pointer-events-auto lg:group-focus-within:opacity-100 lg:group-hover:pointer-events-auto lg:group-hover:opacity-100">
            {onPublish && (
                <button
                    type="button"
                    disabled={disabled}
                    className={`${buttonBase} px-2.5 hover:border-success-line hover:text-success-bright`}
                    onClick={() => void onPublish()}
                >
                    Publish
                </button>
            )}
            {onDraft && (
                <button
                    type="button"
                    disabled={disabled}
                    className={textButton}
                    onClick={() => void onDraft()}
                >
                    Move to draft
                </button>
            )}
            {onDownload && (
                <button
                    type="button"
                    disabled={disabled}
                    className={textButton}
                    onClick={() => void onDownload()}
                >
                    Download .md
                </button>
            )}
            {onDelete && (
                <button
                    type="button"
                    disabled={disabled}
                    aria-label="Delete"
                    title="Delete"
                    className={`${buttonBase} w-8 justify-center hover:border-danger-hover-line hover:bg-danger-bg hover:text-danger pointer-coarse:w-11`}
                    onClick={() => void onDelete()}
                >
                    <HugeiconsIcon icon={Delete02Icon} size={14} />
                </button>
            )}
        </div>
    )
}
