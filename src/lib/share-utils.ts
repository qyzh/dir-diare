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
    | {
          /** A selected passage; it keeps the Post it was selected from. */
          kind: 'excerpt'
          slug: string
          title: string
          text: string
          path: string
      }

/** The kind the `/og/story` image renders; an excerpt renders as a quote. */
export type StoryKind = 'quote' | 'song' | 'post'

const STORY_TEXT_MAX: Record<StoryKind, number> = {
    quote: 220,
    song: 140,
    post: 160,
}
const STORY_BY_MAX = 120
const OG_SUMMARY_MAX = 140

/** Where a source lives when the caller does not say. */
function defaultStoryPath(kind: StoryKind, id: string): string {
    return kind === 'song'
        ? `/m#${id}`
        : kind === 'post'
          ? `/w/${id}`
          : `/n#${id}`
}

export function getStoryShare(source: ShareStorySource) {
    const kind: StoryKind = source.kind === 'excerpt' ? 'quote' : source.kind
    const id =
        source.kind === 'post' || source.kind === 'excerpt'
            ? source.slug
            : source.id
    const path =
        source.kind === 'post' || source.kind === 'excerpt'
            ? source.path
            : source.kind === 'song'
              ? defaultStoryPath('song', id)
              : (source.path ?? defaultStoryPath('quote', id))
    const shareUrl = `${SITE_URL.replace(/\/$/, '')}${path}`
    let text: string
    let by: string
    let copyPayload: string
    let shareText: string | undefined
    let preview: string
    if (source.kind === 'quote') {
        text = source.note
        // The story image credits the author alone; copied text keeps the source.
        by = source.author?.trim() ?? ''
        const credit = [by, source.source?.trim()].filter(Boolean).join(' — ')
        preview = clampText(text, 220)
        copyPayload = `“${preview}”${credit ? ` — ${credit}` : ''}\n— via ${shareUrl}`
    } else if (source.kind === 'excerpt') {
        text = source.text
        by = source.title
        copyPayload = `“${clampText(text, 280)}”${by ? ` — ${by}` : ''}\n— via ${shareUrl}`
        shareText = `“${clampText(text, 140)}”${by ? ` — ${by}` : ''}`
        preview = clampText(text, 64)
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
    const storyText = clampText(text, STORY_TEXT_MAX[kind])
    const params = new URLSearchParams({
        kind,
        text: source.kind === 'excerpt' ? storyText : text,
        id,
        path,
    })
    if (by) params.set('by', by)
    return {
        kind,
        shareUrl,
        storyUrl: `/og/story?${params}`,
        filename: `dir-diare-${kind}-${id.slice(0, 24).replace(/[^a-z0-9-]/gi, '-')}.png`,
        title: `${source.kind === 'quote' ? 'Quote' : source.title} — dir-diare`,
        /** Plain text for the clipboard, ending with the source link. */
        text: copyPayload,
        /** Shorter text handed to the system share sheet with the image. */
        shareText: shareText ?? copyPayload,
        preview,
    }
}

/**
 * Reads the `/og/story` query string written by `getStoryShare`. Returns
 * null when there is nothing to render; otherwise every field is clamped.
 */
export function parseStoryParams(params: URLSearchParams) {
    const kindParam = params.get('kind')
    const kind: StoryKind =
        kindParam === 'song' ? 'song' : kindParam === 'post' ? 'post' : 'quote'
    const text = params.get('text')?.trim() ?? ''
    if (!text) return null
    const by = params.get('by')?.trim() ?? ''
    const id = params.get('id')?.trim() ?? ''
    const path = params.get('path')?.trim() ?? ''
    return {
        kind,
        text: clampText(text, STORY_TEXT_MAX[kind]),
        by: by ? clampText(by, STORY_BY_MAX) : '',
        idLabel: id.slice(0, 24),
        path: path
            ? path.startsWith('/')
                ? path
                : `/${path}`
            : defaultStoryPath(kind, id),
    }
}

/** Clamps text for an `/og` card summary; null when there is nothing to show. */
export function clampSummary(raw: string | null | undefined): string | null {
    return raw?.trim() ? clampText(raw, OG_SUMMARY_MAX) : null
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
