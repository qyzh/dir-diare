type CalloutType = 'info' | 'warning' | 'error' | 'success' | 'important'

interface UKCalloutProps {
    type?: CalloutType
    /** Handwritten heading; defaults to a short phrase per type. */
    title?: string
    children: React.ReactNode
    className?: string
}

// 7×7 pixel sprites, one per type. '#' is a filled cell.
const SPRITES: Record<CalloutType, string[]> = {
    info: [
        '...#...',
        '.......',
        '..###..',
        '...#...',
        '...#...',
        '...#...',
        '.#####.',
    ],
    warning: [
        '...#...',
        '...#...',
        '...#...',
        '...#...',
        '...#...',
        '.......',
        '...#...',
    ],
    error: [
        '##...##',
        '.##.##.',
        '..###..',
        '...#...',
        '..###..',
        '.##.##.',
        '##...##',
    ],
    success: [
        '......#',
        '.....##',
        '#...##.',
        '##.##..',
        '.###...',
        '..#....',
        '.......',
    ],
    important: [
        '...#...',
        '..##...',
        '..###..',
        '.#####.',
        '.######',
        '.######',
        '..####.',
    ],
}

const DEFAULT_TITLES: Record<CalloutType, string> = {
    info: 'good to know',
    warning: 'careful',
    error: 'this breaks',
    success: 'it worked',
    important: "don't skip this",
}

function Sprite({ type }: { type: CalloutType }) {
    const cells = SPRITES[type].flatMap((row, y) =>
        [...row].flatMap((cell, x) =>
            cell === '#'
                ? [<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />]
                : []
        )
    )
    return (
        <svg
            className="mdx-callout__sprite"
            width={21}
            height={21}
            viewBox="0 0 7 7"
            shapeRendering="crispEdges"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
        >
            {cells}
        </svg>
    )
}

export default function UKCallout({
    type = 'info',
    title,
    children,
    className = '',
}: UKCalloutProps) {
    const resolved: CalloutType = type in SPRITES ? type : 'info'
    return (
        <div
            role="note"
            data-type={resolved}
            className={`mdx-callout${className ? ` ${className}` : ''}`}
        >
            <div className="mdx-callout__title">
                <Sprite type={resolved} />
                <span>{title ?? DEFAULT_TITLES[resolved]}</span>
            </div>
            <div className="mdx-callout__body">{children}</div>
        </div>
    )
}
