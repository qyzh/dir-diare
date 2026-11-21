'use client'

import Image, { type ImageProps } from 'next/image'
import { useCallback, useState } from 'react'

type ManagedImageProps = Omit<ImageProps, 'src'> & {
    src: string
    /** Fade in on load. Off where the caller already animates opacity. */
    fade?: boolean
    /** Offer a retry button on the failure tile. Off inside links. */
    retry?: boolean
}

/**
 * next/image for uploads: a blur preview when its stored placeholder is known,
 * otherwise a fade in from the page's quiet card colour, and a tile in the
 * site's style (never the browser's broken-image icon) when it fails to load.
 */
export function ManagedImage({
    fade = true,
    retry = true,
    className = '',
    blurDataURL,
    alt,
    fill,
    width,
    height,
    onLoad,
    onError,
    ...props
}: ManagedImageProps) {
    const [attempt, setAttempt] = useState(0)
    const [state, setState] = useState<'loading' | 'loaded' | 'failed'>(
        'loading'
    )
    // An image that finished (or failed) before hydration never fires onLoad.
    const settle = useCallback((img: HTMLImageElement | null) => {
        if (img?.complete) setState(img.naturalWidth > 0 ? 'loaded' : 'failed')
    }, [])

    if (state === 'failed') {
        const compact = typeof width === 'number' && width < 200
        return (
            <span
                role="img"
                aria-label={alt ? `${alt} (image didn't load)` : undefined}
                aria-hidden={alt ? undefined : true}
                className={`img-fail ${fill ? 'absolute inset-0' : ''} ${className}`}
                style={
                    fill || !width || !height
                        ? undefined
                        : {
                              aspectRatio: `${width} / ${height}`,
                              width: '100%',
                              maxWidth: width,
                          }
                }
            >
                <span>{compact ? 'no image' : "image didn't load"}</span>
                {retry ? (
                    <button
                        type="button"
                        className="img-fail__retry"
                        onClick={() => {
                            setState('loading')
                            setAttempt((n) => n + 1)
                        }}
                    >
                        retry
                    </button>
                ) : null}
            </span>
        )
    }

    const blurred = Boolean(blurDataURL)
    // Never hide an above-the-fold image until hydration: it would hold back
    // the largest paint. The blur preview is a transition of its own.
    const eager = Boolean(props.priority || props.preload)
    const fades = fade && !blurred && !eager
    return (
        <Image
            key={attempt}
            ref={settle}
            alt={alt}
            fill={fill}
            width={width}
            height={height}
            placeholder={blurred ? 'blur' : undefined}
            blurDataURL={blurDataURL}
            className={`${className}${fades ? ' img-fade' : ''}`}
            data-load={state}
            onLoad={(event) => {
                setState('loaded')
                onLoad?.(event)
            }}
            onError={(event) => {
                setState('failed')
                onError?.(event)
            }}
            {...props}
        />
    )
}
