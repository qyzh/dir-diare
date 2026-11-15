import React from 'react'
import { citeRefKey } from '@/lib/shared/citations'

export interface CiteProps {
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
    /** Number shown in place of n, once the reference list is sorted (set by the post renderer). */
    shownAs?: string
    /** How many cites to the same source came before this one, plus one (set by the MDX pipeline). */
    occurrence?: number | string
}

export default function Cite({
    targetId,
    n,
    label,
    page,
    p,
    title,
    children,
    className = '',
    shownAs,
    occurrence,
}: CiteProps) {
    const pageRef = page ?? p
    const numStr = n !== undefined && n !== '' ? String(n) : undefined
    const baseText = children ? children : (shownAs ?? numStr ?? label ?? '1')
    const displayText = pageRef ? `${baseText}: ${pageRef}` : baseText

    const resolvedTarget = targetId
        ? targetId.replace(/^#/, '')
        : numStr
          ? `citation-${numStr}`
          : 'citation'

    const href = `#${resolvedTarget}`
    // The first cite of a source owns `cite-ref-<key>` (the back-link target); repeats get a suffix.
    const nth = Number(occurrence) || 1
    const refId = `cite-ref-${citeRefKey(numStr, targetId)}${nth > 1 ? `-${nth}` : ''}`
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
