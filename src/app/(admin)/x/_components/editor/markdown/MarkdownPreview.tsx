import MdxPreview from '../MdxPreview'

/** Shared preview pane for both inline and focus modes. */
export default function MarkdownPreview({
    value,
    className = '',
}: {
    value: string
    className?: string
}) {
    if (!value.trim()) {
        return (
            <span className="font-mono text-xs text-text-dim">
                Nothing to preview yet.
            </span>
        )
    }
    return (
        <div
            className={`journal-article-body ${className}`}
            style={
                {
                    '--article-ink': '#ddd4c9',
                    '--article-ink-soft': '#b0a598',
                    '--article-ink-muted': '#7a6e65',
                    '--article-line': '#2c261f',
                    '--article-accent': '#c4aa7e',
                } as React.CSSProperties
            }
        >
            <MdxPreview source={value} />
        </div>
    )
}
