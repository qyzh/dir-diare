'use client'

import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'

type ImageProps = {
    src?: string
    alt?: string
    model?: 'blueprint' | 'wsketch' | 'oldsketch' | 'blackboard'
    size?: 'small' | 'medium' | 'large' | 'hero' | 'thumbnail'
    className?: string
    width?: number
    height?: number
    priority?: boolean
    quality?: number
}

function normalizeImageSrc(src: string): string {
    const trimmed = src.trim()
    if (!trimmed) return trimmed
    if (trimmed.startsWith('api/images/')) return `/${trimmed}`
    if (trimmed.startsWith('images/')) return `/${trimmed}`
    const canBeLocalUpload =
        trimmed.startsWith('/api/images/') || trimmed.includes('/api/images/')
    if (!canBeLocalUpload) return trimmed
    try {
        const parsed = new URL(trimmed)
        const isLocalhost =
            parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
        if (isLocalhost && parsed.pathname.startsWith('/api/images/')) {
            return `${parsed.pathname}${parsed.search}${parsed.hash}`
        }
    } catch {
        // keep relative
    }
    return trimmed
}

export default function AttractiveImage({
    src,
    alt,
    width,
    height,
    priority,
    quality,
}: ImageProps) {
    // mounted = lightbox is in the DOM; visible = CSS opacity is 1
    const [mounted, setMounted] = useState(false)
    const [visible, setVisible] = useState(false)

    const open = useCallback(() => {
        setMounted(true)
        // allow one frame to paint before transitioning in
        requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    }, [])

    const close = useCallback(() => {
        setVisible(false)
    }, [])

    // unmount after the fade-out transition finishes (300 ms)
    useEffect(() => {
        if (mounted && !visible) {
            const id = setTimeout(() => setMounted(false), 300)
            return () => clearTimeout(id)
        }
    }, [mounted, visible])

    useEffect(() => {
        if (!mounted) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close()
        }
        document.addEventListener('keydown', onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.removeEventListener('keydown', onKey)
            document.body.style.overflow = prev
        }
    }, [mounted, close])

    if (typeof src !== 'string' || !src.trim()) return null
    const normalizedSrc = normalizeImageSrc(src)

    const hasDims = Boolean(width && height)

    // Shared image classes:
    // - rounded-xl lives on the <Image> itself — no overflow-hidden on the wrapper
    //   needed, so the zoom is never clipped.
    // - group-hover:scale-[1.03] gives a gentle, unclipped zoom.
    // - group-hover:shadow-xl adds depth without layout shift.
    // - active:scale-[0.98] gives tactile click feedback instantly (no transition).
    const imgClass =
        'block max-w-full h-auto w-auto rounded-xl origin-center will-change-transform ' +
        'transition-[transform,box-shadow,filter] duration-500 ease-out ' +
        'group-hover:scale-[1.03] group-hover:shadow-xl group-hover:brightness-105 ' +
        'active:scale-[0.98] active:brightness-95 active:transition-none'

    return (
        <>
            <figure className="my-8">
                {/*
                 * Outer div: NO overflow-hidden — that was the root cause of the
                 * zoom being clipped. `group` drives child hover classes.
                 */}
                <div
                    className="group relative inline-block max-w-full cursor-zoom-in"
                    onClick={open}
                    role="button"
                    tabIndex={0}
                    aria-label={alt ? `Open image: ${alt}` : 'Open image'}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            open()
                        }
                    }}
                >
                    {hasDims ? (
                        <Image
                            src={normalizedSrc}
                            alt={alt || ''}
                            width={width!}
                            height={height!}
                            priority={priority}
                            quality={quality}
                            className={imgClass}
                            style={{ maxWidth: '100%', height: 'auto' }}
                        />
                    ) : (
                        <Image
                            src={normalizedSrc}
                            alt={alt || ''}
                            width={1600}
                            height={1200}
                            priority={priority}
                            quality={quality}
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 720px"
                            className={imgClass}
                            style={{
                                width: 'auto',
                                height: 'auto',
                                maxWidth: '100%',
                            }}
                        />
                    )}
                </div>
                {alt && (
                    <figcaption className="mt-2 text-sm text-center text-text-mid">
                        {alt}
                    </figcaption>
                )}
            </figure>

            {/* Lightbox — mounted controls DOM presence, visible drives CSS transitions */}
            {mounted && (
                <div
                    className="fixed inset-0 z-[100] grid place-items-center p-4 md:p-8 cursor-zoom-out"
                    style={{
                        backgroundColor: `rgba(0,0,0,${visible ? 0.85 : 0})`,
                        backdropFilter: `blur(${visible ? 6 : 0}px)`,
                        WebkitBackdropFilter: `blur(${visible ? 6 : 0}px)`,
                        transition:
                            'background-color 300ms ease, backdrop-filter 300ms ease, -webkit-backdrop-filter 300ms ease',
                    }}
                    onClick={close}
                    role="dialog"
                    aria-modal="true"
                    aria-label={alt || 'Image preview'}
                >
                    {/* Close button */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            close()
                        }}
                        aria-label="Close"
                        className="absolute top-4 right-4 z-10 rounded-full bg-white/10 hover:bg-white/25 active:bg-white/10 text-white w-9 h-9 flex items-center justify-center backdrop-blur transition-colors cursor-pointer"
                    >
                        ✕
                    </button>

                    {/* Image container — fades and scales in together */}
                    <div
                        className="pointer-events-auto flex items-center justify-center"
                        style={{
                            opacity: visible ? 1 : 0,
                            transform: visible ? 'scale(1)' : 'scale(0.94)',
                            transition:
                                'opacity 300ms ease, transform 300ms ease',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {hasDims ? (
                            <Image
                                src={normalizedSrc}
                                alt={alt || ''}
                                width={width!}
                                height={height!}
                                quality={quality ?? 90}
                                className="block object-contain rounded-lg shadow-2xl cursor-default max-w-[90vw] max-h-[85vh] w-auto h-auto"
                                style={{
                                    width: 'auto',
                                    height: 'auto',
                                    maxWidth: '90vw',
                                    maxHeight: '85vh',
                                }}
                                priority
                            />
                        ) : (
                            <Image
                                src={normalizedSrc}
                                alt={alt || ''}
                                width={1920}
                                height={1280}
                                quality={quality ?? 90}
                                sizes="90vw"
                                className="block object-contain rounded-lg shadow-2xl cursor-default max-w-[90vw] max-h-[85vh] w-auto h-auto"
                                style={{
                                    width: 'auto',
                                    height: 'auto',
                                    maxWidth: '90vw',
                                    maxHeight: '85vh',
                                }}
                                priority
                            />
                        )}
                    </div>

                    {/* Caption fades in slightly delayed */}
                    {alt && (
                        <div
                            className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[90vw] px-4 py-2 rounded-full bg-black/60 text-white text-sm text-center backdrop-blur pointer-events-none"
                            style={{
                                opacity: visible ? 1 : 0,
                                transition: 'opacity 300ms ease 100ms',
                            }}
                        >
                            {alt}
                        </div>
                    )}
                </div>
            )}
        </>
    )
}

export { normalizeImageSrc }
