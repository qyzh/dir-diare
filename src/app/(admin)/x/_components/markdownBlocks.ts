'use client'

export interface MarkdownBlock {
    /** Exclusive-end offset into the full source string. */
    start: number
    end: number
    text: string
    kind: 'code' | 'jsx' | 'text'
}

const FENCE_RE = /^\s*(```|~~~)/
const JSX_OPEN_RE = /^\s*<([A-Za-z][\w.-]*)\b[^<>]*>\s*$/
const SELF_CLOSING_RE = /\/>\s*$/

function closingTagFor(openLine: string): string | null {
    const m = JSX_OPEN_RE.exec(openLine)
    if (!m) return null
    if (SELF_CLOSING_RE.test(openLine)) return null
    // A line that already contains its closing tag is self-contained.
    if (openLine.includes(`</${m[1]}`)) return null
    return m[1]
}

/**
 * Split markdown source into top-level blocks. Fenced code and MDX/JSX
 * containers stay intact so preview block index N maps to source block N.
 * Pure-whitespace separator lines are skipped (not returned as blocks).
 */
export function splitMarkdownBlocks(value: string): MarkdownBlock[] {
    const lines = value.split('\n')
    const offsets: number[] = new Array(lines.length)
    let pos = 0
    for (let i = 0; i < lines.length; i++) {
        offsets[i] = pos
        pos += lines[i].length + 1 // +1 for the stripped '\n'
    }

    const blocks: MarkdownBlock[] = []
    const push = (from: number, to: number, kind: MarkdownBlock['kind']) => {
        if (to <= from) return
        const start = offsets[from]
        const end = to < lines.length ? offsets[to] : value.length
        const text = value.slice(start, end)
        if (!text.trim()) return
        blocks.push({ start, end, text, kind })
    }

    let i = 0
    while (i < lines.length) {
        if (!lines[i].trim()) {
            i++
            continue
        }
        const fence = FENCE_RE.exec(lines[i])
        if (fence) {
            const marker = fence[1]
            const from = i
            i++
            while (i < lines.length && !lines[i].trimStart().startsWith(marker))
                i++
            if (i < lines.length) i++ // consume closing fence
            push(from, i, 'code')
            continue
        }
        const tag = closingTagFor(lines[i])
        if (tag) {
            const from = i
            i++
            while (i < lines.length && !lines[i].includes(`</${tag}`)) i++
            if (i < lines.length) i++ // consume closing tag line
            push(from, i, 'jsx')
            continue
        }
        const from = i
        i++
        while (
            i < lines.length &&
            lines[i].trim() &&
            !FENCE_RE.test(lines[i]) &&
            !closingTagFor(lines[i])
        )
            i++
        push(from, i, 'text')
    }
    return blocks
}

/**
 * Wrap the first occurrence of `selected` inside `blockText` with
 * open/close. Falls back to the trimmed selection. When the occurrence is
 * already wrapped (e.g. selecting rendered bold and hitting Bold again),
 * unwraps instead — Notion-style toggle. Returns null when the selection
 * cannot be located (caller should no-op, never corrupt).
 */
export function wrapFirstOccurrence(
    blockText: string,
    selected: string,
    open: string,
    close: string
): string | null {
    let target = selected
    let idx = blockText.indexOf(target)
    if (idx === -1) {
        target = selected.trim()
        if (!target) return null
        idx = blockText.indexOf(target)
        if (idx === -1) return null
    }
    const before = blockText.slice(idx - open.length, idx)
    const after = blockText.slice(
        idx + target.length,
        idx + target.length + close.length
    )
    if (before === open && after === close) {
        return (
            blockText.slice(0, idx - open.length) +
            target +
            blockText.slice(idx + target.length + close.length)
        )
    }
    return (
        blockText.slice(0, idx) +
        open +
        target +
        close +
        blockText.slice(idx + target.length)
    )
}
