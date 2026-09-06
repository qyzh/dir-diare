import React from 'react'

export interface UKCiteProps {
    /** Target citation anchor ID (default: 'citation' or 'citation-N') */
    targetId?: string
    /** Citation index number, e.g. n={1} or n={2} */
    n?: number | string
    /** Custom label or number (default: n or '1') */
    label?: string
    /** Page or pinpoint reference (e.g. 'p. 42') */
    page?: string
    p?: string
    /** Tooltip preview text */
    title?: string
    /** Custom children content */
    children?: React.ReactNode
    className?: string
}

export default function UKCite({
    targetId,
    n,
    label,
    page,
    p,
    title,
    children,
    className = '',
}: UKCiteProps) {
    const pageRef = page ?? p
    const numStr = n !== undefined ? String(n) : undefined
    const baseText = children
        ? children
        : numStr !== undefined
          ? numStr
          : label
            ? label
            : '1'
    const displayText = pageRef ? `${baseText}: ${pageRef}` : baseText

    const resolvedTarget = targetId
        ? targetId.replace(/^#/, '')
        : numStr
          ? `citation-${numStr}`
          : 'citation'

    const href = `#${resolvedTarget}`
    const refId = numStr ? `cite-ref-${numStr}` : `cite-ref-${resolvedTarget}`

    return (
        <sup
            className={`inline-block ml-0.5 align-super text-[0.72rem] font-mono leading-none select-none ${className}`}
        >
            <a
                href={href}
                id={refId}
                title={title || 'Jump to citation source'}
                aria-label={`Citation reference: ${displayText}`}
                className="inline-flex items-center px-1 py-[2px] rounded-[2px] text-accent hover:text-text-bright border border-accent/30 hover:border-accent bg-bg-card/90 hover:bg-bg-accent/20 transition-all duration-150 no-underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
            >
                [{displayText}]
            </a>
        </sup>
    )
}
