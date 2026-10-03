import type { ComponentPropsWithoutRef } from 'react'

export type HrVariant = 'dotted' | 'hatch' | 'pixel' | 'noise'

type HrProps = ComponentPropsWithoutRef<'hr'> & {
    variant?: HrVariant
}

const VARIANT_CLASS: Record<HrVariant, string> = {
    dotted: 'mdx-hr--dotted',
    hatch: 'mdx-hr--hatch',
    pixel: 'mdx-hr--pixel',
    noise: 'mdx-hr--noise',
}

export default function Hr({
    variant = 'dotted',
    className = '',
    ...props
}: HrProps) {
    const v = (variant as HrVariant) in VARIANT_CLASS ? variant : 'dotted'
    const hrClass = ['mdx-hr', VARIANT_CLASS[v], className]
        .filter(Boolean)
        .join(' ')
    return (
        <div
            className="mdx-hr-wrap"
            role="separator"
            aria-orientation="horizontal"
        >
            <hr data-variant={v} className={hrClass} {...props} />
            <span className="mdx-hr-center" aria-hidden="true">
                <span className="mdx-hr-dot" />
                <span className="mdx-hr-dot mdx-hr-dot--accent" />
                <span className="mdx-hr-dot" />
            </span>
        </div>
    )
}

export { Hr }
