import { HugeiconsIcon } from '@hugeicons/react'
import { CancelCircleIcon } from '@hugeicons/core-free-icons'
import type { ImageListItem } from '@/lib/client/image-list'

/** Lists uploaded images so one can be inserted into the text. */
export default function ImagePickerDialog({
    loading,
    error,
    images,
    onRetry,
    onSelect,
    onClose,
}: {
    loading: boolean
    error: string | null
    images: ImageListItem[]
    onRetry: () => void
    onSelect: (image: ImageListItem) => void
    onClose: () => void
}) {
    return (
        <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50"
            onClick={() => onClose()}
        >
            <div
                className="relative max-h-[80vh] w-[90vw] max-w-[640px] overflow-y-auto rounded border border-line bg-bg-card p-5 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-mono text-[11px] text-text-main">
                        Select uploaded image
                    </h3>
                    <button
                        type="button"
                        onClick={() => onClose()}
                        className="text-text-dim hover:text-text-main"
                        title="Close"
                    >
                        <HugeiconsIcon icon={CancelCircleIcon} size={16} />
                    </button>
                </div>
                {loading ? (
                    <p className="font-mono text-xs text-text-dim">
                        Loading images...
                    </p>
                ) : error ? (
                    <div
                        role="alert"
                        className="space-y-2 font-mono text-xs text-danger"
                    >
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={() => onRetry()}
                            className="min-h-10 cursor-pointer underline underline-offset-4 focus-visible:outline focus-visible:outline-accent"
                        >
                            Try again
                        </button>
                    </div>
                ) : images.length === 0 ? (
                    <p className="font-mono text-xs text-text-dim">
                        No uploaded images found.
                    </p>
                ) : (
                    <div className="grid grid-cols-3 gap-3">
                        {images.map((img) => (
                            <button
                                key={img.id}
                                type="button"
                                onClick={() => onSelect(img)}
                                className="group flex flex-col items-center gap-2 rounded border border-line bg-bg p-3 text-center transition-colors hover:border-accent hover:bg-bg-hover"
                                title={img.filename}
                            >
                                <img
                                    src={img.url}
                                    alt={img.filename}
                                    className="h-20 w-full rounded object-cover border border-line"
                                    loading="lazy"
                                />
                                <span className="block w-full truncate font-mono text-[9px] text-text-mid">
                                    {img.filename}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
