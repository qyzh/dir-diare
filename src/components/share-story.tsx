'use client'

import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Share08Icon,
    Download01Icon,
    Link01Icon,
    Tick01Icon,
    Copy01Icon,
} from '@hugeicons/core-free-icons'
import { SITE_URL } from '@/lib/constants'

function clampText(s: string, max: number): string {
    const t = s.trim().replace(/\s+/g, ' ')
    if (t.length <= max) return t
    const sliced = t.slice(0, max)
    const idx = sliced.lastIndexOf(' ')
    return (idx > max * 0.6 ? sliced.slice(0, idx) : sliced) + '\u2026'
}

function formatSongLyric(d: string): string {
    return clampText(d, 140)
}

function formatQuote(d: string): string {
    return clampText(d, 220)
}

function buildShareUrl(kind: 'quote' | 'song' | 'post', id: string): string {
    const base = SITE_URL.replace(/\/$/, '')
    if (kind === 'song') return `${base}/m#${id}`
    if (kind === 'post') return `${base}/w/${id}`
    return `${base}/n#${id}`
}

function buildCopyPayload(
    kind: 'quote' | 'song' | 'post',
    data: {
        title?: string
        singer?: string
        note?: string
        author?: string
        source?: string
        summary?: string
    },
    shareUrl: string
): string {
    if (kind === 'quote') {
        const note = formatQuote(data.note ?? '')
        const author = data.author?.trim()
        const source = data.source?.trim()
        const attribution = [author, source].filter(Boolean).join(' — ')
        const head = `\u201C${note}\u201D`
        if (attribution)
            return `${head} \u2014 ${attribution}\n\u2014 via ${shareUrl}`
        return `${head}\n\u2014 via ${shareUrl}`
    }
    if (kind === 'song') {
        const title = (data.title ?? '').trim()
        const singer = (data.singer ?? '').trim()
        const lyric = data.note ? formatSongLyric(data.note) : ''
        const header = singer ? `${title} \u2014 ${singer}` : title
        if (lyric) return `${header}\n\u201C${lyric}\u201D\nvia ${shareUrl}`
        return `${header}\nvia ${shareUrl}`
    }
    const title = (data.title ?? '').trim()
    const summary = data.summary ? clampText(data.summary, 140) : ''
    if (summary) return `${title}\n${summary}\nvia ${shareUrl}`
    return `${title}\nvia ${shareUrl}`
}

async function copyText(text: string): Promise<boolean> {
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

async function triggerDownload(url: string, filename: string) {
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

async function trySystemShare(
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

function buildStoryUrl(
    kind: 'quote' | 'song' | 'post',
    text: string,
    by: string,
    id: string
): string {
    const p = new URLSearchParams()
    p.set('kind', kind)
    p.set('text', text)
    if (by) p.set('by', by)
    if (id) p.set('id', id)
    return `/og/story?${p.toString()}`
}

type ShareStoryProps =
    | {
          kind: 'quote'
          id: string
          note: string
          author?: string
          source?: string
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
      }

export default function ShareStoryButton(props: ShareStoryProps) {
    const [open, setOpen] = useState(false)
    const [busy, setBusy] = useState<null | 'download' | 'share'>(null)
    const [toast, setToast] = useState<string | null>(null)
    const [copiedKey, setCopiedKey] = useState<null | 'text' | 'link'>(null)
    const rootRef = useRef<HTMLDivElement>(null)

    const kind = props.kind as 'quote' | 'song' | 'post'
    const id =
        kind === 'post'
            ? (props as Extract<ShareStoryProps, { kind: 'post' }>).slug
            : (props as Extract<ShareStoryProps, { kind: 'quote' | 'song' }>).id
    const textForImage =
        kind === 'quote'
            ? ((props as Extract<ShareStoryProps, { kind: 'quote' }>).note ??
              '')
            : kind === 'song'
              ? ((props as Extract<ShareStoryProps, { kind: 'song' }>).lyric ??
                (props as Extract<ShareStoryProps, { kind: 'song' }>).title)
              : ((props as Extract<ShareStoryProps, { kind: 'post' }>).title ??
                '')
    const byForImage =
        kind === 'quote'
            ? [
                  (props as Extract<ShareStoryProps, { kind: 'quote' }>).author,
                  (props as Extract<ShareStoryProps, { kind: 'quote' }>).source,
              ]
                  .filter(Boolean)
                  .join(' — ')
            : kind === 'song'
              ? `${(props as Extract<ShareStoryProps, { kind: 'song' }>).title} — ${(props as Extract<ShareStoryProps, { kind: 'song' }>).singer}`
              : ((props as Extract<ShareStoryProps, { kind: 'post' }>)
                    .summary ?? '')
    const storyUrl = buildStoryUrl(kind, textForImage, byForImage, id)
    const shareUrl = buildShareUrl(kind, id)
    const shareFilename = `dir-diare-${kind}-${id.slice(0, 24).replace(/[^a-z0-9-]/gi, '-')}.png`
    const canShareFile =
        typeof navigator !== 'undefined' &&
        typeof (navigator as unknown as { canShare?: unknown }).canShare ===
            'function'

    const copyPayload =
        kind === 'quote'
            ? buildCopyPayload(
                  kind,
                  {
                      note: (
                          props as Extract<ShareStoryProps, { kind: 'quote' }>
                      ).note,
                      author: (
                          props as Extract<ShareStoryProps, { kind: 'quote' }>
                      ).author,
                      source: (
                          props as Extract<ShareStoryProps, { kind: 'quote' }>
                      ).source,
                  },
                  shareUrl
              )
            : kind === 'song'
              ? buildCopyPayload(
                    kind,
                    {
                        title: (
                            props as Extract<ShareStoryProps, { kind: 'song' }>
                        ).title,
                        singer: (
                            props as Extract<ShareStoryProps, { kind: 'song' }>
                        ).singer,
                        note: (
                            props as Extract<ShareStoryProps, { kind: 'song' }>
                        ).lyric,
                    },
                    shareUrl
                )
              : buildCopyPayload(
                    kind,
                    {
                        title: (
                            props as Extract<ShareStoryProps, { kind: 'post' }>
                        ).title,
                        summary: (
                            props as Extract<ShareStoryProps, { kind: 'post' }>
                        ).summary,
                    },
                    shareUrl
                )

    useEffect(() => {
        if (!open) return
        const onDown = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node))
                setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    useEffect(() => {
        if (!toast) return
        const t = setTimeout(() => setToast(null), 2400)
        return () => clearTimeout(t)
    }, [toast])

    const showToast = (m: string) => setToast(m)

    const flashCopied = (k: 'text' | 'link') => {
        setCopiedKey(k)
        setTimeout(() => setCopiedKey(null), 1800)
    }

    const onCopyText = async () => {
        const ok = await copyText(copyPayload)
        if (ok) {
            flashCopied('text')
            showToast('Copied to clipboard')
        } else {
            showToast('Copy failed — press Ctrl+C')
            try {
                window.prompt('Copy this text:', copyPayload)
            } catch {}
        }
    }

    const onCopyLink = async () => {
        const ok = await copyText(shareUrl)
        if (ok) {
            flashCopied('link')
            showToast('Link copied')
        } else showToast('Could not copy link')
    }

    const onDownload = async () => {
        if (busy) return
        setBusy('download')
        try {
            const opened = await triggerDownload(storyUrl, shareFilename)
            showToast(
                opened ? 'Image saved' : 'Opened in new tab — hold to save'
            )
        } finally {
            setBusy(null)
        }
    }

    const onShare = async () => {
        if (busy) return
        setBusy('share')
        try {
            const res = await fetch(storyUrl)
            if (!res.ok) throw new Error(String(res.status))
            const blob = await res.blob()
            const file = new File([blob], shareFilename, {
                type: blob.type || 'image/png',
            })
            const title =
                kind === 'quote'
                    ? 'Quote — dir-diare'
                    : kind === 'song'
                      ? `${(props as Extract<ShareStoryProps, { kind: 'song' }>).title} — dir-diare`
                      : `${(props as Extract<ShareStoryProps, { kind: 'post' }>).title} — dir-diare`
            const ok = await trySystemShare(file, title, copyPayload)
            if (ok) showToast('Shared')
            else {
                const saved = await triggerDownload(storyUrl, shareFilename)
                showToast(
                    saved
                        ? 'Downloaded — open Instagram to post'
                        : 'Opened — save then post to Story'
                )
            }
        } catch {
            window.open(storyUrl, '_blank', 'noopener,noreferrer')
            showToast('Tap & hold the image to save')
        } finally {
            setBusy(null)
        }
    }

    const preview =
        kind === 'quote'
            ? formatQuote(
                  (props as Extract<ShareStoryProps, { kind: 'quote' }>).note
              )
            : kind === 'song'
              ? (props as Extract<ShareStoryProps, { kind: 'song' }>).lyric
                  ? formatSongLyric(
                        (props as Extract<ShareStoryProps, { kind: 'song' }>)
                            .lyric!
                    )
                  : `${(props as Extract<ShareStoryProps, { kind: 'song' }>).title} — ${(props as Extract<ShareStoryProps, { kind: 'song' }>).singer}`
              : clampText(
                    (props as Extract<ShareStoryProps, { kind: 'post' }>).title,
                    64
                )

    return (
        <div ref={rootRef} className="relative inline-flex">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label={
                    kind === 'quote'
                        ? 'Share quote'
                        : kind === 'song'
                          ? 'Share song'
                          : 'Share post'
                }
                aria-haspopup="menu"
                className={[
                    'inline-flex items-center gap-1.5',
                    'h-8 px-3',
                    'font-body text-[11px] tracking-wide',
                    'border border-dashed transition-colors duration-200',
                    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500',
                    'cursor-pointer select-none',
                    'border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200',
                ].join(' ')}
            >
                <HugeiconsIcon
                    icon={Share08Icon}
                    size={14}
                    className="transition-all duration-200 text-neutral-400 group-hover:text-neutral-200"
                />
                Share
            </button>

            {open ? (
                <div
                    role="menu"
                    className={[
                        'absolute right-0 top-[calc(100%+8px)] z-20',
                        'min-w-[232px] w-[232px]',
                        'border border-line bg-bg-card',
                        'shadow-[0_8px_28px_rgba(0,0,0,0.45)]',
                        'p-1.5',
                    ].join(' ')}
                >
                    <div className="px-2 pt-1.5 pb-2">
                        <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-muted">
                            {kind === 'quote'
                                ? 'Share this quote'
                                : kind === 'song'
                                  ? 'Share this song'
                                  : 'Share this post'}
                        </p>
                        <p className="mt-1 font-mono text-[11px] leading-[1.4] text-text-dim line-clamp-2 break-words">
                            {preview}
                        </p>
                    </div>

                    <div className="h-px bg-line/60 my-1" />

                    <button
                        type="button"
                        role="menuitem"
                        onClick={onDownload}
                        disabled={busy !== null}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left font-mono text-xs tracking-wide text-text-main hover:bg-bg-hover disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                        <HugeiconsIcon
                            icon={Download01Icon}
                            size={14}
                            className="shrink-0 text-text-mid"
                        />
                        <span className="flex-1">
                            {busy === 'download'
                                ? 'Preparing…'
                                : 'Download 1080×1920'}
                        </span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        onClick={onShare}
                        disabled={busy !== null}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left font-mono text-xs tracking-wide text-text-main hover:bg-bg-hover disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                        <HugeiconsIcon
                            icon={Share08Icon}
                            size={14}
                            className="shrink-0 text-text-mid"
                        />
                        <span className="flex-1">
                            {busy === 'share'
                                ? 'Preparing…'
                                : canShareFile
                                  ? 'Share…'
                                  : 'Share / Download'}
                        </span>
                    </button>
                    {!canShareFile ? (
                        <p className="px-2.5 pb-1.5 -mt-1 font-mono text-[10px] leading-[1.4] text-text-muted">
                            Your browser can&apos;t share files — will download
                            instead.
                        </p>
                    ) : null}

                    <div className="h-px bg-line/60 my-1" />

                    <button
                        type="button"
                        role="menuitem"
                        onClick={onCopyText}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left font-mono text-xs tracking-wide text-text-main hover:bg-bg-hover transition-colors cursor-pointer"
                    >
                        <HugeiconsIcon
                            icon={
                                copiedKey === 'text' ? Tick01Icon : Copy01Icon
                            }
                            size={14}
                            className="shrink-0 text-text-mid"
                        />
                        <span className="flex-1">
                            {copiedKey === 'text' ? 'Copied!' : 'Copy text'}
                        </span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={onCopyLink}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left font-mono text-xs tracking-wide text-text-main hover:bg-bg-hover transition-colors cursor-pointer"
                    >
                        <HugeiconsIcon
                            icon={
                                copiedKey === 'link' ? Tick01Icon : Link01Icon
                            }
                            size={14}
                            className="shrink-0 text-text-mid"
                        />
                        <span className="flex-1">
                            {copiedKey === 'link' ? 'Copied!' : 'Copy link'}
                        </span>
                    </button>
                </div>
            ) : null}

            {toast ? (
                <div className="absolute right-0 top-[calc(100%+8px)] pointer-events-none">
                    <div className="mt-[168px] sm:mt-[132px] border border-line bg-bg-hover px-3 py-2 font-mono text-[11px] tracking-wide text-text-main whitespace-nowrap animate-[toast-in_200ms_ease-out]">
                        {toast}
                    </div>
                </div>
            ) : null}
        </div>
    )
}
