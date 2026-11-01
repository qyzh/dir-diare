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
    const tooltip =
        title ||
        (pageRef
            ? `Citation ${baseText}, ${pageRef}. Jump to source`
            : 'Jump to citation source')

    return (
        <sup className={`mdx-cite select-none ${className}`}>
            <a
                href={href}
                id={refId}
                title={tooltip}
                aria-label={`Citation reference: ${displayText}`}
                className="mdx-cite__link"
            >
                {baseText}
            </a>
        </sup>
    )
}
