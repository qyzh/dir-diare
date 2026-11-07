/**
 * Unsaved Markdown drafts kept in the browser, one per editor key
 * (`posts:new`, `posts:<slug>`, …). The storage is passed in so tests can use
 * a fake; any storage failure leaves drafts off rather than breaking writing.
 */
export interface Draft {
    text: string
    savedAt: number
}

export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const PREFIX = 'md-draft:'

export function createDraftStore(storage: () => DraftStorage | null) {
    // Text that was just saved for real; a late autosave must not revive it.
    const savedText = new Map<string, string>()

    const attempt = <T>(run: (s: DraftStorage) => T, fallback: T): T => {
        try {
            const s = storage()
            return s ? run(s) : fallback
        } catch {
            return fallback
        }
    }

    return {
        read(key: string): Draft | null {
            return attempt((s) => {
                const raw = s.getItem(PREFIX + key)
                if (!raw) return null
                const draft: unknown = JSON.parse(raw)
                if (
                    !draft ||
                    typeof draft !== 'object' ||
                    !('text' in draft) ||
                    typeof draft.text !== 'string' ||
                    !('savedAt' in draft) ||
                    typeof draft.savedAt !== 'number'
                )
                    return null
                return { text: draft.text, savedAt: draft.savedAt }
            }, null)
        },
        write(key: string, text: string, now: number): void {
            if (savedText.get(key) === text) return
            attempt(
                (s) =>
                    s.setItem(
                        PREFIX + key,
                        JSON.stringify({ text, savedAt: now })
                    ),
                undefined
            )
        },
        remove(key: string): void {
            attempt((s) => s.removeItem(PREFIX + key), undefined)
        },
        /** The text was saved to the server; forget the draft for good. */
        clear(key: string, saved: string): void {
            savedText.set(key, saved)
            attempt((s) => s.removeItem(PREFIX + key), undefined)
        },
    }
}

export type DraftStore = ReturnType<typeof createDraftStore>

export const browserDrafts = createDraftStore(() =>
    typeof window === 'undefined' ? null : window.localStorage
)

/** A draft is worth offering only when it holds text the editor did not load. */
export function draftToOffer(
    draft: Draft | null,
    loadedText: string
): Draft | null {
    return draft && draft.text.trim() && draft.text !== loadedText
        ? draft
        : null
}

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function draftAge(savedAt: number, now: number): string {
    const minutes = Math.floor((now - savedAt) / 60_000)
    if (minutes < 1) return 'just now'
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} h ago`
    const days = Math.floor(hours / 24)
    return `${days} ${days === 1 ? 'day' : 'days'} ago`
}
