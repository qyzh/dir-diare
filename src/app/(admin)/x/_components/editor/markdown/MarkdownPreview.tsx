import type { CSSProperties } from 'react'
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
        // Breakout images measure against the preview pane, not the viewport.
        <div
            className={`journal-article-body ${className}`}
            style={{ '--bleed-w': '100cqw' } as CSSProperties}
        >
            <MdxPreview source={value} />
        </div>
    )
}
