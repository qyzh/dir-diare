/**
 * Delivers a Share source in the browser: copy to the clipboard, the system
 * share sheet, or a download. The pure source identity lives in
 * `shared/share-source.ts`, which server routes also use.
 */

export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text)
        return true
    } catch {
        try {
            const ta = document.createElement('textarea')
            ta.value = text
            ta.setAttribute('readonly', '')
            ta.style.position = 'fixed'
            ta.style.opacity = '0'
            document.body.appendChild(ta)
            ta.select()
            const ok = document.execCommand('copy')
            ta.remove()
            return ok
        } catch {
            return false
        }
    }
}

async function fetchImage(url: string): Promise<Blob> {
    const res = await fetch(url)
    if (!res.ok) throw new Error(String(res.status))
    return res.blob()
}

function downloadBlob(blob: Blob, filename: string): 'downloaded' {
    const blobUrl = URL.createObjectURL(blob)
    try {
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = filename
        document.body.appendChild(a)
        try {
            a.click()
        } finally {
            a.remove()
        }
        return 'downloaded'
    } finally {
        setTimeout(() => URL.revokeObjectURL(blobUrl), 4000)
    }
}

function openImage(url: string): 'opened' {
    window.open(url, '_blank', 'noopener,noreferrer')
    return 'opened'
}

/** Toast wording after saving the story image. */
export function describeDownload(outcome: 'downloaded' | 'opened'): string {
    return outcome === 'downloaded'
        ? 'Image saved'
        : 'Opened in new tab — hold to save'
}

/** Whether this browser can hand a file to the system share sheet. */
export function canShareFiles(): boolean {
    return (
        typeof navigator !== 'undefined' &&
        typeof (navigator as { canShare?: unknown }).canShare === 'function'
    )
}

export async function downloadStoryImage(url: string, filename: string) {
    try {
        return downloadBlob(await fetchImage(url), filename)
    } catch {
        return openImage(url)
    }
}

async function trySystemShare(
    file: File,
    title: string,
    text: string
): Promise<'shared' | 'cancelled' | null> {
    try {
        if (
            typeof navigator.canShare !== 'function' ||
            typeof navigator.share !== 'function' ||
            !navigator.canShare({ files: [file] })
        )
            return null
        await navigator.share({
            files: [file],
            title,
            text,
        })
        return 'shared'
    } catch (e: unknown) {
        const name = (e as { name?: string })?.name
        return name === 'AbortError' ? 'cancelled' : null
    }
}

export type ShareOutcome = 'shared' | 'cancelled' | 'downloaded' | 'opened'

/** Toast wording for a finished share; null when the user cancelled. */
export function describeShareOutcome(outcome: ShareOutcome): string | null {
    switch (outcome) {
        case 'shared':
            return 'Shared'
        case 'downloaded':
            return 'Downloaded — open Instagram to post'
        case 'opened':
            return 'Opened — save then post to Story'
        case 'cancelled':
            return null
    }
}

export async function shareStoryImage(story: {
    storyUrl: string
    filename: string
    title: string
    text: string
    shareText?: string
}): Promise<ShareOutcome> {
    try {
        const blob = await fetchImage(story.storyUrl)
        const outcome =
            typeof File === 'undefined'
                ? null
                : await trySystemShare(
                      new File([blob], story.filename, {
                          type: blob.type || 'image/png',
                      }),
                      story.title,
                      story.shareText ?? story.text
                  )
        return outcome ?? downloadBlob(blob, story.filename)
    } catch {
        return openImage(story.storyUrl)
    }
}
