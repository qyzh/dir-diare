import { SITE_URL } from './constants'

export type ShareStorySource =
    | {
          kind: 'quote'
          id: string
          note: string
          author?: string
          source?: string
          path?: string
      }
    | {
          kind: 'song'
          id: string
          title: string
          singer: string
          lyric?: string
      }
    | {
          kind: 'post'
          slug: string
          title: string
          summary?: string
          path: string
      }

export function getStoryShare(source: ShareStorySource) {
    const kind = source.kind
    const id = kind === 'post' ? source.slug : source.id
    const path =
        kind === 'post'
            ? source.path
            : kind === 'song'
              ? `/m#${id}`
              : (source.path ?? `/n#${id}`)
    const shareUrl = `${SITE_URL.replace(/\/$/, '')}${path}`
    let text: string
    let by: string
    let copyPayload: string
    let preview: string
    if (source.kind === 'quote') {
        text = source.note
        by = [source.author?.trim(), source.source?.trim()]
            .filter(Boolean)
            .join(' — ')
        preview = clampText(text, 220)
        copyPayload = `“${preview}”${by ? ` — ${by}` : ''}\n— via ${shareUrl}`
    } else if (source.kind === 'song') {
        text = source.lyric || source.title
        by = `${source.title} — ${source.singer}`
        const lyric = source.lyric ? `\n“${clampText(source.lyric, 140)}”` : ''
        copyPayload = `${source.title.trim()}${source.singer.trim() ? ` — ${source.singer.trim()}` : ''}${lyric}\nvia ${shareUrl}`
        preview = source.lyric ? clampText(source.lyric, 140) : by
    } else {
        text = source.title
        by = source.summary ?? ''
        copyPayload = `${source.title.trim()}${source.summary ? `\n${clampText(source.summary, 140)}` : ''}\nvia ${shareUrl}`
        preview = clampText(source.title, 64)
    }
    const params = new URLSearchParams({ kind, text, id, path })
    if (by) params.set('by', by)
    return {
        kind,
        shareUrl,
        storyUrl: `/og/story?${params}`,
        filename: `dir-diare-${kind}-${id.slice(0, 24).replace(/[^a-z0-9-]/gi, '-')}.png`,
        title: `${source.kind === 'quote' ? 'Quote' : source.title} — dir-diare`,
        text: copyPayload,
        preview,
    }
}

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

export async function shareStoryImage(story: {
    storyUrl: string
    filename: string
    title: string
    text: string
}) {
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
                      story.text
                  )
        return outcome ?? downloadBlob(blob, story.filename)
    } catch {
        return openImage(story.storyUrl)
    }
}
