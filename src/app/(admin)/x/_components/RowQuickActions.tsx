'use client'

import Link from 'next/link'
import UKButton from '@/components/ui/ukbtn'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Delete02Icon,
    File01Icon,
    PencilEdit01Icon,
    Upload01Icon,
} from '@hugeicons/core-free-icons'

interface RowQuickActionsProps {
    editHref: string
    onPublish?: () => void | Promise<void>
    onDraft?: () => void | Promise<void>
    onDelete?: () => void | Promise<void>
    disabled?: boolean
}

/**
 * Row-level quick actions. Icon buttons carry aria-label + native tooltip;
 * 32px minimum hit area (44px effective row spacing on touch).
 */
export default function RowQuickActions({
    editHref,
    onPublish,
    onDraft,
    onDelete,
    disabled = false,
}: RowQuickActionsProps) {
    return (
        <div className="flex items-center justify-end gap-1.5">
            {onPublish && (
                <UKButton
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    aria-label="Publish"
                    title="Publish"
                    onClick={() => void onPublish()}
                >
                    <HugeiconsIcon icon={Upload01Icon} size={13} />
                </UKButton>
            )}
            {onDraft && (
                <UKButton
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    aria-label="Move to draft"
                    title="Move to draft"
                    onClick={() => void onDraft()}
                >
                    <HugeiconsIcon icon={File01Icon} size={13} />
                </UKButton>
            )}
            <Link href={editHref} aria-label="Edit">
                <UKButton
                    size="sm"
                    variant="secondary"
                    disabled={disabled}
                    title="Edit"
                >
                    <HugeiconsIcon icon={PencilEdit01Icon} size={13} />
                </UKButton>
            </Link>
            {onDelete && (
                <UKButton
                    size="sm"
                    variant="error"
                    disabled={disabled}
                    aria-label="Delete"
                    title="Delete"
                    onClick={() => void onDelete()}
                >
                    <HugeiconsIcon icon={Delete02Icon} size={13} />
                </UKButton>
            )}
        </div>
    )
}
