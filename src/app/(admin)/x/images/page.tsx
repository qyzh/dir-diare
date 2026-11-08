'use client'

import { deleteImage } from '@/lib/client/admin-api'
import { useCallback, useEffect, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Delete02Icon, ImageUploadIcon } from '@hugeicons/core-free-icons'
import { ListingLine } from '@/components/shell/page-header'
import { loadImageList, type ImageListItem } from '@/lib/client/image-list'
import AdminShell from '../_components/shell/AdminShell'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import EmptyState from '../_components/ui/EmptyState'
import { useToast } from '../_components/ui/Toaster'

export default function ImagesManagePage() {
    const [images, setImages] = useState<ImageListItem[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [pendingDelete, setPendingDelete] = useState<ImageListItem | null>(
        null
    )
    const [deleting, setDeleting] = useState(false)
    const { toast } = useToast()

    const loadImages = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            setImages(await loadImageList())
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Failed to load images'
            )
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void loadImages()
    }, [loadImages])

    const confirmDelete = useCallback(async () => {
        if (!pendingDelete || deleting) return
        setDeleting(true)
        try {
            await deleteImage(pendingDelete.id)
            setImages((prev) => prev.filter((i) => i.id !== pendingDelete.id))
            toast('success', 'Image deleted')
            setPendingDelete(null)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Failed to delete image'
            )
        } finally {
            setDeleting(false)
        }
    }, [pendingDelete, deleting, toast])

    return (
        <AdminShell
            title="Images"
            note={loading || error ? null : `${images.length} uploaded`}
        >
            <ListingLine
                command="ls ~/img"
                count={
                    error
                        ? null
                        : loading
                          ? 'loading'
                          : `${images.length} image${images.length === 1 ? '' : 's'}`
                }
                className="mt-6"
            />

            {loading ? (
                <p className="pt-6 text-sm text-text-dim">Loading images…</p>
            ) : error ? (
                <div
                    role="alert"
                    className="space-y-2 pt-6 text-sm text-danger"
                >
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => void loadImages()}
                        className="min-h-10 cursor-pointer underline underline-offset-4 focus-visible:outline focus-visible:outline-accent"
                    >
                        Try again
                    </button>
                </div>
            ) : images.length === 0 ? (
                <div className="pt-4">
                    <EmptyState
                        icon={ImageUploadIcon}
                        message="No uploaded images."
                        hint="Images you add in the post editor appear here."
                    />
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3 pt-4 md:grid-cols-3 lg:grid-cols-4">
                    {images.map((img) => (
                        <div
                            key={img.id}
                            className="group relative border border-line bg-bg-card p-2.5 transition-colors duration-150 hover:border-accent-dim"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={img.url}
                                alt={img.filename}
                                className="aspect-[4/3] w-full border border-line bg-bg-header object-contain"
                            />
                            <div className="mt-2 flex items-center justify-between gap-2">
                                <span
                                    className="truncate text-xs text-text-mid"
                                    title={img.filename}
                                >
                                    {img.filename}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPendingDelete(img)}
                                    aria-label={`Delete ${img.filename}`}
                                    className="-m-2 shrink-0 cursor-pointer p-2 text-text-dim transition-colors duration-150 hover:text-danger focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger/60"
                                >
                                    <HugeiconsIcon
                                        icon={Delete02Icon}
                                        size={14}
                                    />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <ConfirmDialog
                open={!!pendingDelete}
                loading={deleting}
                title="Delete this image?"
                description={
                    <>
                        Image “{pendingDelete?.filename}” will be permanently
                        removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void confirmDelete()}
                onCancel={() => setPendingDelete(null)}
            />
        </AdminShell>
    )
}
