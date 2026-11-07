'use client'

import { useCallback, useState } from 'react'
import { loadImageList, type ImageListItem } from '@/lib/client/image-list'

/** Open/closed state and the loaded list for the uploaded-image picker. */
export function useImagePicker() {
    const [isOpen, setIsOpen] = useState(false)
    const [images, setImages] = useState<ImageListItem[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const open = useCallback(async () => {
        setIsOpen(true)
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

    const close = useCallback(() => setIsOpen(false), [])

    return { isOpen, images, loading, error, open, close }
}
