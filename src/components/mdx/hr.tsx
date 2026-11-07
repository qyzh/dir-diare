import type { ComponentPropsWithoutRef } from 'react'

export type HrVariant = 'dotted' | 'hatch' | 'pixel' | 'noise' | 'scribble'

export type HrColor = 'line' | 'accent' | 'yellow' | 'green' | 'red'

type HrProps = ComponentPropsWithoutRef<'hr'> & {
    variant?: HrVariant
    color?: HrColor
}

const VARIANT_CLASS: Record<HrVariant, string> = {
    dotted: 'mdx-hr--dotted',
    hatch: 'mdx-hr--hatch',
    pixel: 'mdx-hr--pixel',
    noise: 'mdx-hr--noise',
    scribble: 'mdx-hr--scribble',
}

// Same ink family as the annotation marks in mdx-components. Line and accent
// follow the active theme; the marker inks stay fixed.
const COLOR_HEX: Record<HrColor, string> = {
    line: 'var(--color-line)',
    accent: 'var(--color-accent)',
    yellow: '#c9a84e',
    green: '#6db87a',
    red: '#c07070',
}

/** Hand-drawn pen scratch: two overlapping wobbled passes plus a tail flick. */
function Scribble({ color }: { color: string }) {
    return (
        <svg
            viewBox="0 0 300 24"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-6 w-full"
            style={{ color }}
        >
            <path
                d="M6 15 C 50 11, 90 17, 140 13 S 230 10, 294 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.9"
            />
            <path
                d="M10 17 C 70 14, 130 18, 190 14 S 260 15, 290 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.45"
            />
            <path
                d="M288 13 C 292 12, 295 11, 297 9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
            />
        </svg>
    )
}

export default function Hr({
    variant = 'scribble',
    color = 'line',
    className = '',
    ...props
}: HrProps) {
    const v = (variant as HrVariant) in VARIANT_CLASS ? variant : 'scribble'
    const c = (color as HrColor) in COLOR_HEX ? color : 'line'
    const hrClass = ['mdx-hr', VARIANT_CLASS[v], className]
        .filter(Boolean)
        .join(' ')
    return (
        <div
            className="mdx-hr-wrap my-[2em] flex items-center justify-center"
            role="separator"
            aria-orientation="horizontal"
        >
            {v === 'scribble' ? (
                <Scribble color={COLOR_HEX[c]} />
            ) : (
                <>
                    <hr data-variant={v} className={hrClass} {...props} />
                    <span className="mdx-hr-center" aria-hidden="true">
                        <span className="mdx-hr-dot" />
                        <span className="mdx-hr-dot mdx-hr-dot--accent" />
                        <span className="mdx-hr-dot" />
                    </span>
                </>
            )}
        </div>
    )
}

export { Hr }
