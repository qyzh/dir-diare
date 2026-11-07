/**
 * Undo history for the Markdown textarea. React's controlled textarea loses
 * the browser's own undo stack on every render, so the editor keeps this one.
 * Every operation returns a new history; nothing is mutated.
 */
export interface EditHistory {
    entries: string[]
    index: number
}

export function startHistory(text: string): EditHistory {
    return { entries: [text], index: 0 }
}

/** Records `text` as the newest entry, dropping anything that could be redone. */
export function record(history: EditHistory, text: string): EditHistory {
    if (history.entries[history.index] === text) return history
    const entries = [...history.entries.slice(0, history.index + 1), text]
    return { entries, index: entries.length - 1 }
}

/** Steps back; `text` is null when there is nothing earlier. */
export function undo(history: EditHistory): {
    history: EditHistory
    text: string | null
} {
    if (history.index <= 0) return { history, text: null }
    const index = history.index - 1
    return { history: { ...history, index }, text: history.entries[index] }
}

/** Steps forward; `text` is null when there is nothing to redo. */
export function redo(history: EditHistory): {
    history: EditHistory
    text: string | null
} {
    if (history.index >= history.entries.length - 1)
        return { history, text: null }
    const index = history.index + 1
    return { history: { ...history, index }, text: history.entries[index] }
}
