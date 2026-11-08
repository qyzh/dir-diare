'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { getStoryShare } from '@/lib/shared/share-source'
import {
    canShareFiles,
    copyText,
    describeDownload,
    describeShareOutcome,
    downloadStoryImage,
    shareStoryImage,
} from '@/lib/client/share-delivery'

type Story = ReturnType<typeof getStoryShare>
export type ShareBusy = 'copy' | 'image' | 'download'

const TOAST_MS = 2400

/**
 * The share actions a menu offers for one Share source, with the busy state
 * that keeps one image request at a time and the toast that reports results.
 */
export function useShareActions(story: Story) {
    const [busy, setBusy] = useState<ShareBusy | null>(null)
    const [toast, setToast] = useState<string | null>(null)
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const busyRef = useRef(false)

    useEffect(
        () => () => {
            if (toastTimer.current) clearTimeout(toastTimer.current)
        },
        []
    )

    const showToast = useCallback((message: string) => {
        if (toastTimer.current) clearTimeout(toastTimer.current)
        setToast(message)
        toastTimer.current = setTimeout(() => setToast(null), TOAST_MS)
    }, [])

    /** Runs `task` unless another busy action is running; false when skipped. */
    const runBusy = useCallback(
        async (key: ShareBusy, task: () => Promise<void>): Promise<boolean> => {
            if (busyRef.current) return false
            busyRef.current = true
            setBusy(key)
            try {
                await task()
                return true
            } finally {
                busyRef.current = false
                setBusy(null)
            }
        },
        []
    )

    /** Copies `text` and toasts either message; resolves to whether it copied. */
    const copy = useCallback(
        async (text: string, messages: { copied: string; failed: string }) => {
            const ok = await copyText(text)
            showToast(ok ? messages.copied : messages.failed)
            return ok
        },
        [showToast]
    )

    const shareImage = useCallback(
        () =>
            runBusy('image', async () => {
                const message = describeShareOutcome(
                    await shareStoryImage(story)
                )
                if (message) showToast(message)
            }),
        [runBusy, showToast, story]
    )

    const download = useCallback(
        () =>
            runBusy('download', async () => {
                showToast(
                    describeDownload(
                        await downloadStoryImage(story.storyUrl, story.filename)
                    )
                )
            }),
        [runBusy, showToast, story]
    )

    return {
        busy,
        toast,
        canShareFile: canShareFiles(),
        runBusy,
        copy,
        shareImage,
        download,
    }
}
