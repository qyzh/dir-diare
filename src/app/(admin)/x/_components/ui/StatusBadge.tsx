interface StatusBadgeProps {
    status: string
}

/** Published/draft pill — token-based so it stays consistent with the palette. */
export default function StatusBadge({ status }: StatusBadgeProps) {
    const isPublished = status === 'published'
    return (
        <span
            className={`shrink-0 text-xs px-1.5 py-0.5 font-mono uppercase tracking-[0.18em] ${
                isPublished
                    ? 'border-success-line bg-success-bg text-success'
                    : 'border-line bg-bg text-text-muted'
            }`}
        >
            {status}
        </span>
    )
}
