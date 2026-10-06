/**
 * Low-level sharing primitives shared by `ShareStoryButton` and the
 * `SelectionShare` tooltip. Extracted so both code paths perform clipboard /
 * file-download / system-share identically without duplicating logic.
 */

export function clampText(s: string, max: number): string {
    const t = s.trim().replace(/\s+/g, ' ')
    if (t.length <= max) return t
    const sliced = t.slice(0, max)
    const idx = sliced.lastIndexOf(' ')
    return (idx > max * 0.6 ? sliced.slice(0, idx) : sliced) + '\u2026'
}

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

export async function triggerDownload(
    url: string,
    filename: string
): Promise<boolean> {
    try {
        const res = await fetch(url)
        if (!res.ok) throw new Error(String(res.status))
        const blob = await res.blob()
        const blobUrl = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = filename
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(blobUrl), 4000)
        return true
    } catch {
        window.open(url, '_blank', 'noopener,noreferrer')
        return false
    }
}

export async function trySystemShare(
    file: File,
    title: string,
    text: string
): Promise<boolean> {
    const nav: unknown = navigator
    const canShareWithFile =
        typeof (nav as { canShare?: (d: unknown) => boolean }).canShare ===
            'function' &&
        (nav as { canShare: (d: unknown) => boolean }).canShare({
            files: [file],
        })
    if (!canShareWithFile) return false
    try {
        await (
            navigator as unknown as { share: (d: unknown) => Promise<void> }
        ).share({
            files: [file],
            title,
            text,
        })
        return true
    } catch (e: unknown) {
        const name = (e as { name?: string })?.name
        if (name === 'AbortError') return true
        return false
    }
}
