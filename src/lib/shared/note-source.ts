/** How a quote's source reads on the page. */
export type NoteSource =
    | { kind: 'link'; href: string; label: string }
    | { kind: 'text'; label: string }

/** Seconds as a video clock: 919 → `15:19`, 5588 → `1:33:08`. */
export function formatClock(seconds: number): string {
    const s = Math.floor(seconds)
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const pad = (n: number) => String(n).padStart(2, '0')
    return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}

/** YouTube's `t` parameter: `919`, `919s` or `1h2m3s`. */
function parseStart(value: string | null): number | null {
    if (!value) return null
    if (/^\d+s?$/.test(value)) return parseInt(value, 10) || null
    const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value)
    if (!match || !match[0]) return null
    const [, h = '0', m = '0', sec = '0'] = match
    return +h * 3600 + +m * 60 + +sec || null
}

/**
 * Names a source in words a reader understands instead of a raw URL:
 * a YouTube link with a start time becomes "watch from 1:33:08", Threads
 * becomes "read on Threads", any other link its site name. Plain text
 * (a book title, say) is left as it is.
 */
export function describeNoteSource(
    source: string | undefined
): NoteSource | null {
    const value = source?.trim()
    if (!value) return null
    if (!/^https?:\/\//i.test(value)) return { kind: 'text', label: value }

    let url: URL
    try {
        url = new URL(value)
    } catch {
        return { kind: 'text', label: value }
    }
    const host = url.hostname.replace(/^(www|m)\./, '')
    const link = (label: string): NoteSource => ({
        kind: 'link',
        href: value,
        label,
    })

    if (host === 'youtu.be' || host.endsWith('youtube.com')) {
        const start = parseStart(url.searchParams.get('t'))
        return link(
            start ? `watch from ${formatClock(start)}` : 'watch on YouTube'
        )
    }
    if (host === 'threads.com' || host === 'threads.net') {
        return link('read on Threads')
    }
    return link(host)
}
