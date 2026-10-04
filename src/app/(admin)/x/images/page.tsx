'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ImageUploadIcon,
    Image01Icon,
    Delete02Icon,
} from '@hugeicons/core-free-icons'
import AdminShell from '../_components/AdminShell'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { useToast } from '../_components/ui/Toaster'

interface ImageItem {
    id: string
    url: string
    filename: string
    contentType: string
    size: number
    uploadDate: string
}

export default function ImagesManagePage() {
    const [images, setImages] = useState<ImageItem[]>([])
    const [loading, setLoading] = useState(true)
    const [pendingDelete, setPendingDelete] = useState<ImageItem | null>(null)
    const [deleting, setDeleting] = useState(false)
    const { toast } = useToast()

    const loadImages = useCallback(async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/images')
            const payload = await res.json()
            const list = (payload?.images || []) as ImageItem[]
            setImages(
                list.map((img: any) => ({
                    id: img.id,
                    url: `/api/images/${img.id}`,
                    filename: img.filename || `image-${img.id}`,
                    contentType: img.contentType || '',
                    size: img.size || 0,
                    uploadDate: img.uploadDate || '',
                }))
            )
        } catch {
            toast('danger', 'Failed to load images')
        } finally {
            setLoading(false)
        }
    }, [toast])

    useEffect(() => {
        loadImages()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const confirmDelete = useCallback(async () => {
        if (!pendingDelete || deleting) return
        setDeleting(true)
        try {
            const res = await fetch(`/api/images/${pendingDelete.id}`, {
                method: 'DELETE',
            })
            if (!res.ok) throw new Error('Failed to delete image')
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
        <AdminShell title="Manage Images">
            <div className="mb-6 flex items-end justify-between">
                <div>
                    <h2 className="font-mono text-sm tracking-[0.1em] uppercase text-text-dim">
                        Uploaded images
                    </h2>
                    <p className="mt-1 font-mono text-xs text-text-muted">
                        {images.length} image{images.length === 1 ? '' : 's'} ·
                        Admin only
                    </p>
                </div>
            </div>

            {loading ? (
                <p className="font-mono text-xs text-text-dim">
                    Loading images...
                </p>
            ) : images.length === 0 ? (
                <p className="font-mono text-xs text-text-dim">
                    No uploaded images.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {images.map((img) => (
                        <div
                            key={img.id}
                            className="group relative border border-line bg-bg-card p-3 transition-colors hover:border-text-dim"
                        >
                            <img
                                src={img.url}
                                alt={img.filename}
                                className="aspect-[4/3] w-full rounded border border-line object-cover"
                            />
                            <div className="mt-2 flex items-center justify-between gap-2">
                                <span
                                    className="truncate font-mono text-[9px] text-text-mid"
                                    title={img.filename}
                                >
                                    {img.filename}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPendingDelete(img)}
                                    aria-label={`Delete ${img.filename}`}
                                    className="shrink-0 text-danger transition-colors hover:text-danger/80"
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
