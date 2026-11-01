interface StatusBadgeProps {
    status: string
}

/** Published/draft label, token-based so it follows the palette. */
export default function StatusBadge({ status }: StatusBadgeProps) {
    const isPublished = status === 'published'
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 font-mono text-xs ${
                isPublished
                    ? 'border-success-line bg-success-bg text-success-bright'
                    : 'border-line text-text-dim'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${isPublished ? 'bg-success-bright' : 'bg-text-dim'}`}
            />
            {isPublished ? 'Published' : 'Draft'}
        </span>
    )
}
