'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import type { UnsplashPhoto } from '@/types/unsplash'
import { TTilt } from '@/components/motion/t-tilt'

interface GalleryClientProps {
    initialPhotos: UnsplashPhoto[]
    initialHasMore: boolean
}

export default function GalleryClient({
    initialPhotos,
    initialHasMore,
}: GalleryClientProps) {
    const [photos, setPhotos] = useState<UnsplashPhoto[]>(initialPhotos)
    const [page, setPage] = useState(2) // next page to fetch
    const [hasMore, setHasMore] = useState(initialHasMore)
    const [loading, setLoading] = useState(false)
    const sentinelRef = useRef<HTMLDivElement>(null)
    const loadingRef = useRef(false) // guard against double-fires

    const loadMore = useCallback(async () => {
        if (loadingRef.current || !hasMore) return
        loadingRef.current = true
        setLoading(true)

        try {
            const res = await fetch(`/api/photos?page=${page}`)
            if (!res.ok) throw new Error('fetch failed')
            const data: { photos: UnsplashPhoto[]; hasMore: boolean } =
                await res.json()
            setPhotos((prev) => [...prev, ...data.photos])
            setHasMore(data.hasMore)
            setPage((p) => p + 1)
        } catch (err) {
            console.error('[gallery] load more failed:', err)
        } finally {
            setLoading(false)
            loadingRef.current = false
        }
    }, [page, hasMore])

    // Infinite scroll sentinel
    useEffect(() => {
        const sentinel = sentinelRef.current
        if (!sentinel) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadMore()
                }
            },
            { rootMargin: '300px' } // start loading 300px before the bottom edge
        )
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [loadMore])

    return (
        <>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
                {photos.map((photo, i) => (
                    <TTilt
                        key={photo.id}
                        className="mb-4 block break-inside-avoid"
                    >
                        <a
                            href={photo.links.html}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={
                                photo.alt_description ??
                                photo.description ??
                                'Photo on Unsplash'
                            }
                            className="block border border-line bg-bg-card p-1.5 transition-[border-color] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:border-text-mid"
                        >
                            <Image
                                src={photo.urls.regular}
                                alt={
                                    photo.alt_description ??
                                    photo.description ??
                                    'Photo'
                                }
                                width={photo.width}
                                height={photo.height}
                                className="w-full h-auto object-contain"
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, calc((100vw - 8rem) / 3)"
                                priority={i < 3}
                            />
                        </a>
                    </TTilt>
                ))}
            </div>

            {/* Sentinel + loading indicator — shimmer text (15) */}
            <div ref={sentinelRef} className="h-px" aria-hidden="true" />
            {loading && (
                <div
                    className="py-6 text-center text-sm"
                    aria-label="Loading more photos"
                >
                    <span
                        className="t-shimmer text-sm"
                        data-text="Loading more photos"
                    >
                        Loading more photos
                    </span>
                </div>
            )}
            {!hasMore && photos.length > 0 && (
                <p className="py-8 text-center text-xs tracking-widest text-text-muted">
                    - end of gallery -
                </p>
            )}
        </>
    )
}
