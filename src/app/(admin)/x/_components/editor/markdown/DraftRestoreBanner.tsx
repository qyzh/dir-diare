import { draftAge, type Draft } from './draftStore'

/** Offers back text that was typed here but never saved. */
export default function DraftRestoreBanner({
    draft,
    onRestore,
    onDiscard,
}: {
    draft: Draft
    onRestore: () => void
    onDiscard: () => void
}) {
    return (
        <div
            role="status"
            className="flex flex-wrap items-center gap-3 border-b border-line bg-bg px-3 py-2 font-mono text-[11px] text-text-mid"
        >
            <span>
                Unsaved draft from {draftAge(draft.savedAt, Date.now())}.
            </span>
            <button
                type="button"
                onClick={onRestore}
                className="min-h-8 pointer-coarse:min-h-11 cursor-pointer text-accent underline underline-offset-4 hover:text-accent-bright focus-visible:outline focus-visible:outline-accent"
            >
                Restore
            </button>
            <button
                type="button"
                onClick={onDiscard}
                className="min-h-8 pointer-coarse:min-h-11 cursor-pointer text-text-dim underline underline-offset-4 hover:text-text-mid focus-visible:outline focus-visible:outline-accent"
            >
                Discard
            </button>
        </div>
    )
}
