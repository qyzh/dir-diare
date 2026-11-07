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
        <div className={`journal-article-body ${className}`}>
            <MdxPreview source={value} />
        </div>
    )
}
