import { imageJsxSnippet, normalizeImageSpan } from '@/lib/shared/mdx-image'
import type { MdxAction, ToolbarAction, ToolbarActionId } from './editorActions'

/** A textarea selection; `start === end` is a caret. */
export interface TextSelection {
    start: number
    end: number
}

/** The text after an edit and the selection to restore in the textarea. */
export interface TextEdit {
    text: string
    selection: TextSelection
}

function splice(text: string, { start, end }: TextSelection, insert: string) {
    return `${text.slice(0, start)}${insert}${text.slice(end)}`
}

/** Replaces the selection with `snippet` and puts the caret after it. */
export function insertText(
    text: string,
    selection: TextSelection,
    snippet: string
): TextEdit {
    const caret = selection.start + snippet.length
    return {
        text: splice(text, selection, snippet),
        selection: { start: caret, end: caret },
    }
}

/**
 * The part of `after` that differs from `before`, found from the common
 * prefix and suffix. `after.slice(start, end)` is the new text; a pure
 * deletion gives `start === end`. Identical texts give an empty range at the
 * end. When the edit is ambiguous (`aa` to `aaa`) the change is placed at the
 * end, which is where a writer would have typed it.
 */
export function changedRange(before: string, after: string): TextSelection {
    const shortest = Math.min(before.length, after.length)
    let prefix = 0
    while (prefix < shortest && before[prefix] === after[prefix]) prefix++
    let suffix = 0
    while (
        suffix < shortest - prefix &&
        before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
    ) {
        suffix++
    }
    return { start: prefix, end: after.length - suffix }
}

/** Adds `snippet` on its own line at the end, for when no textarea is shown. */
export function appendText(text: string, snippet: string): string {
    const separator = text.endsWith('\n') ? '' : '\n'
    return `${text}${separator}${snippet}\n`
}

/**
 * Applies a Markdown toolbar action. Wraps and line prefixes select the text
 * they wrapped so the next keystroke replaces a placeholder.
 */
export function applyToolbarAction(
    text: string,
    selection: TextSelection,
    action: ToolbarAction
): TextEdit {
    const { start, end } = selection
    const selected = text.slice(start, end)

    if (action.insert) return insertText(text, selection, action.insert)

    if (action.wrap) {
        const [open, close] = action.wrap
        const inner = selected || action.placeholder || ''
        const from = start + open.length
        return {
            text: splice(text, selection, `${open}${inner}${close}`),
            selection: { start: from, end: from + inner.length },
        }
    }

    if (action.line) {
        const prefix = action.line
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        const inner = selected || action.placeholder || ''
        const body = selected ? '' : inner
        const from = start + prefix.length
        return {
            text: splice(
                text,
                { start: lineStart, end: lineStart },
                `${prefix}${body}`
            ),
            // A selection stays selected; a placeholder becomes the selection.
            selection: selected
                ? { start: from, end: end + prefix.length }
                : {
                      start: lineStart + prefix.length,
                      end: lineStart + prefix.length + inner.length,
                  },
        }
    }

    if (action.block) {
        const inner = selected || action.placeholder || ''
        // A fence only opens at the start of a line.
        const lead = start > 0 && text[start - 1] !== '\n' ? '\n' : ''
        return insertText(
            text,
            selection,
            `${lead}${action.block}${inner}\n\`\`\``
        )
    }

    return { text, selection }
}

/** Puts the selected text inside an MDX snippet in place of its sample text. */
export function mdxSnippet(action: MdxAction, selected: string): string {
    if (!selected) return action.snippet
    const { snippet } = action
    switch (action.group) {
        case 'mark':
            return snippet.replace(/>([^<]+)<\/mark>/, `>${selected}</mark>`)
        case 'circle':
        case 'underline':
        case 'annotation':
            return snippet.replace(/>([^<]+)(<\/\w+>)/, `>${selected}$2`)
        case 'tag':
            return snippet.replace(
                />([^<]+)<\/TagUser>/,
                `>${selected}</TagUser>`
            )
        case 'callout':
            return snippet.replace(
                /\n[^\n]+\n(<\/Callout>)/,
                `\n${selected}\n$1`
            )
        case 'quote':
            return snippet.replace(
                /\n[^\n]+\n(<\/[Bb]lockquote>)/,
                `\n${selected}\n$1`
            )
        case 'button':
            return snippet.replace(/>([^<]+)(<\/Button>)/, `>${selected}$2`)
        case 'cite':
            return `<Cite>${selected}</Cite>`
        case 'image':
            return imageJsxSnippet(
                normalizeImageSpan(/span="(\w+)"/.exec(snippet)?.[1]),
                selected
            )
        default:
            return snippet
    }
}

/** Replaces the selection with the MDX snippet, wrapping the trimmed selection. */
export function applyMdxAction(
    text: string,
    selection: TextSelection,
    action: MdxAction
): TextEdit {
    const selected = text.slice(selection.start, selection.end).trim()
    return insertText(text, selection, mdxSnippet(action, selected))
}

export type EditorCommand = 'undo' | 'redo' | ToolbarActionId

/** The command a key press with Ctrl or Cmd stands for, if any. */
export function shortcutCommand(
    key: string,
    { mod, shift }: { mod: boolean; shift: boolean }
): EditorCommand | null {
    if (!mod) return null
    const k = key.toLowerCase()
    if (k === 'z' && !shift) return 'undo'
    if (k === 'y' || (k === 'z' && shift)) return 'redo'
    if (k === 'x' && shift) return 'strike'
    if (k === 'b') return 'bold'
    if (k === 'i') return 'italic'
    if (k === 'k') return 'link'
    return null
}
