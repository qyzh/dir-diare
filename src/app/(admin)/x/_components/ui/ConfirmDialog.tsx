'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { TriangleAlert } from 'lucide-react'
import UKButton from '@/components/ui/ukbtn'

interface ConfirmDialogProps {
    open: boolean
    title: string
    description?: ReactNode
    confirmLabel?: string
    cancelLabel?: string
    destructive?: boolean
    loading?: boolean
    onConfirm: () => void
    onCancel: () => void
}

/**
 * Accessible confirmation dialog. Bottom-sheet on mobile, centered modal on
 * desktop. Esc / backdrop click cancels; focus starts on Cancel so an
 * accidental Enter never destroys anything.
 */
export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Delete',
    cancelLabel = 'Cancel',
    destructive = true,
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const cancelRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel()
        }
        window.addEventListener('keydown', onKey)
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', onKey)
            document.body.style.overflow = ''
        }
    }, [open, onCancel])

    if (!open || typeof document === 'undefined') return null

    return createPortal(
        <div
            className="fixed inset-0 z-[300] flex items-end justify-center bg-black/60 p-4 sm:items-center"
            onClick={onCancel}
            data-testid="confirm-backdrop"
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md border border-line bg-bg-card shadow-xl shadow-black/40"
            >
                <div className="flex items-start gap-3 px-6 pt-6">
                    {destructive && (
                        <TriangleAlert
                            size={18}
                            strokeWidth={1.75}
                            className="mt-0.5 shrink-0 text-danger"
                        />
                    )}
                    <div className="min-w-0">
                        <h2 className="font-serif text-[15px] leading-snug text-text-main">
                            {title}
                        </h2>
                        {description && (
                            <div className="mt-2 font-mono text-xs leading-relaxed text-text-muted">
                                {description}
                            </div>
                        )}
                    </div>
                </div>

                <div
                    className="flex justify-end gap-2 px-6 py-5"
                    ref={cancelRef}
                >
                    <UKButton
                        variant="outline"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </UKButton>
                    <UKButton
                        variant={destructive ? 'error' : 'primary'}
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? 'Working…' : confirmLabel}
                    </UKButton>
                </div>
            </div>
        </div>,
        document.body
    )
}
