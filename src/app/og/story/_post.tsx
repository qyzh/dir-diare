import { bayerTileSvg } from '@/lib/canvas/dither'
import {
    buildTerrainDots,
    dotStyle,
    pinSpots,
    type Tone,
} from '@/lib/canvas/survey-terrain'
import { SHARE_HOST } from '@/lib/shared/constants'
import { ADVANCE, fitText } from '@/lib/shared/story-image'
import { FONT, INK, STORY, StoryFrame, svgDataUrl, Wordmark } from '../_shared'

const { width: W, height: H, pad: PAD } = STORY
const TEXT_TOP = 200
const TEXT_WIDTH = W - PAD * 2
const SUMMARY_WIDTH = 700
const SUMMARY = { size: 34, line: 51 }

const TITLE_STEPS = [
    { size: 110, line: 112 },
    { size: 92, line: 96 },
    { size: 76, line: 80 },
    { size: 64, line: 68 },
] as const

/** The land is laid out at a third of its size, so its dots are 2.5–5 px. */
const LAND_SCALE = 2.5
const LAND_W = W / LAND_SCALE
const LAND_H = 860 / LAND_SCALE
/** Where the land's top edge may sit: below the words, above the title block. */
const LAND_TOP_MIN = 660
const LAND_TOP_MAX = 1000
const BLOCK_ROW = 70
/** Width of the handwritten "you are here". */
const NOTE_WIDTH = 230

const TONE_INK: Record<Tone, string> = {
    dot: INK.main,
    ridge: INK.bright,
    contour: INK.accent,
    haze: INK.mid,
}

/**
 * Seven pins, as on the footer's map. The shared entry is the fifth and
 * the tallest; the others stand for its neighbours and stay grey.
 */
const PIN_WORDS = [3, 5, 2, 4, 9, 3, 4]
const PICKED = 4
/** How much taller than its neighbours the shared entry's pin stands, in land units. */
const PIN_LIFT = 44

/**
 * The footer's survey land as one SVG, in land units (one unit is
 * `LAND_SCALE` px): every dot grouped into one path per tone, then the pins.
 * The land never changes, so it is built once per server instance.
 */
let land: {
    svg: string
    pin: { x: number; top: number; foot: number }
} | null = null

function surveyLand() {
    if (land) return land
    const dots = buildTerrainDots(LAND_W, LAND_H)
    const paths = new Map<number, string[]>()
    for (let i = 0; i < dots.count; i++) {
        const list = paths.get(dots.style[i]) ?? []
        const size = dotStyle(dots.style[i]).size
        list.push(
            `M${Math.round(dots.x[i])} ${Math.round(dots.y[i])}h${size}v${size}h-${size}z`
        )
        paths.set(dots.style[i], list)
    }
    const dotPaths = [...paths]
        .map(([style, list]) => {
            const look = dotStyle(style)
            return `<path fill="${TONE_INK[look.tone]}" fill-opacity="${look.alpha.toFixed(2)}" d="${list.join('')}"/>`
        })
        .join('')

    const spots = pinSpots(PIN_WORDS, LAND_W, LAND_H)
    const pins = spots
        .map((spot, i) => {
            if (i === PICKED) return ''
            const x = Math.round(spot.x)
            const top = Math.round(spot.y - spot.height)
            return `<path fill="${INK.dim}" fill-opacity="0.8" d="M${x} ${top}h1v${Math.round(spot.height)}h-1z"/><path fill="${INK.mid}" d="M${x - 1} ${top - 1}h3v3h-3z"/>`
        })
        .join('')

    const picked = spots[PICKED]
    const px = Math.round(picked.x)
    const foot = Math.round(picked.y)
    // The shared entry's pin stands taller than any other, as a beacon.
    const top = Math.max(4, Math.round(picked.y - picked.height - PIN_LIFT))
    // A dithered pool of light where the shared entry's pin meets the land.
    const glow = (id: string, level: number, color: string) =>
        `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="scale(2.4)">${bayerTileSvg(level, color).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</pattern>`
    const pin = `<defs>${glow('pool', 4, INK.accentDim)}${glow('core', 8, INK.accent)}</defs>
<ellipse cx="${px}" cy="${foot}" rx="46" ry="13" fill="url(#pool)"/>
<ellipse cx="${px}" cy="${foot}" rx="18" ry="5.5" fill="url(#core)"/>
<path fill="${INK.accent}" d="M${px} ${top}h1v${foot - top}h-1z"/>
<path fill="${INK.accentBright}" d="M${px - 2} ${top - 2}h5v5h-5z"/>`

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${LAND_H * LAND_SCALE}" viewBox="0 0 ${LAND_W} ${LAND_H}" shape-rendering="crispEdges">${dotPaths}${pins}${pin}</svg>`
    land = {
        svg: svgDataUrl(svg),
        pin: {
            x: (px + 0.5) * LAND_SCALE,
            top: (top - 2) * LAND_SCALE,
            foot: foot * LAND_SCALE,
        },
    }
    return land
}

/** A path as it reads on a map sheet, cut short to fit its cell. */
function sheetName(path: string) {
    const name = `~${path}`
    return name.length > 19 ? `${name.slice(0, 18)}…` : name
}

interface PostStoryProps {
    title: string
    summary: string
    path: string
    date: string
}

/**
 * A post or project as a still of the footer's survey map: the entry is
 * the one gold pin, "you are here" is written beside it, and the wordmark
 * sits in the map's title block with the sheet and the day it was written.
 */
export function PostStory({ title, summary, path, date }: PostStoryProps) {
    const heading = fitText(title, TEXT_WIDTH, ADVANCE.pixel, TITLE_STEPS, 420)
    const summaryLines = summary
        ? fitText(summary, SUMMARY_WIDTH, ADVANCE.body, [SUMMARY], Infinity)
              .lines
        : 0
    const textBottom =
        TEXT_TOP +
        heading.height +
        (summaryLines ? 40 + summaryLines * SUMMARY.line : 0)
    const { svg, pin } = surveyLand()
    // The land sits as high as it can with the pin's head clear of the words.
    const landTop = Math.round(
        Math.min(
            LAND_TOP_MAX,
            Math.max(LAND_TOP_MIN, textBottom + 70 - pin.top)
        )
    )
    // The note goes right of the pin, unless it would run off the image.
    const noteLeft = pin.x + 36 + NOTE_WIDTH < W
    const noteTop = landTop + pin.top - 18
    const blockRows = date ? 2 : 1

    return (
        <StoryFrame>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
                src={svg}
                width={W}
                height={LAND_H * LAND_SCALE}
                style={{ position: 'absolute', left: 0, top: landTop }}
            />

            <div
                style={{
                    position: 'absolute',
                    top: noteTop,
                    ...(noteLeft
                        ? { left: pin.x + 36 }
                        : { right: W - pin.x + 36 }),
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: noteLeft ? 'flex-start' : 'flex-end',
                    color: INK.accent,
                    fontFamily: FONT.hand,
                    fontSize: 66,
                    lineHeight: 0.9,
                    // Like the footer's pin labels, the note covers what is behind it.
                    padding: '6px 12px',
                    background: INK.bg,
                    transform: 'rotate(-3deg)',
                }}
            >
                <span>you are</span>
                <span>here</span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
                src={svgDataUrl(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="${noteLeft ? 'M66 6C58 36 40 54 12 70M12 70L30 67M12 70L20 54' : 'M14 6C22 36 40 54 68 70M68 70L50 67M68 70L60 54'}" fill="none" stroke="${INK.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                )}
                width={80}
                height={80}
                style={{
                    position: 'absolute',
                    top: noteTop + 108,
                    left: noteLeft ? pin.x + 8 : pin.x - 88,
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    top: TEXT_TOP,
                    left: PAD,
                    width: TEXT_WIDTH,
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <span
                    style={{
                        color: INK.bright,
                        fontFamily: FONT.pixel,
                        fontSize: heading.size,
                        lineHeight: `${heading.line}px`,
                    }}
                >
                    {title}
                </span>
                {summary ? (
                    <span
                        style={{
                            marginTop: 40,
                            width: SUMMARY_WIDTH,
                            color: INK.mid,
                            fontSize: SUMMARY.size,
                            lineHeight: `${SUMMARY.line}px`,
                        }}
                    >
                        {summary}
                    </span>
                ) : null}
            </div>

            {/* The map's title block: wordmark and host, sheet and date. */}
            <div
                style={{
                    position: 'absolute',
                    left: PAD,
                    right: PAD,
                    bottom: PAD,
                    height: blockRows * BLOCK_ROW + 4,
                    display: 'flex',
                    border: `2px solid ${INK.line}`,
                    background: INK.bg,
                }}
            >
                <div
                    style={{
                        flex: 1.15,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 10,
                        padding: '0 30px',
                        borderRight: `2px solid ${INK.line}`,
                    }}
                >
                    <Wordmark size={blockRows === 2 ? 50 : 40} />
                    {blockRows === 2 ? (
                        <span style={{ color: INK.dim, fontSize: 25 }}>
                            {SHARE_HOST}
                        </span>
                    ) : null}
                </div>
                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <BlockCell label="sheet" value={sheetName(path)} />
                    {date ? (
                        <BlockCell label="surveyed" value={date} top />
                    ) : null}
                </div>
            </div>
            {blockRows === 1 ? (
                <span
                    style={{
                        position: 'absolute',
                        left: PAD,
                        bottom: PAD - 48,
                        color: INK.dim,
                        fontSize: 25,
                    }}
                >
                    {SHARE_HOST}
                </span>
            ) : null}
        </StoryFrame>
    )
}

function BlockCell({
    label,
    value,
    top = false,
}: {
    label: string
    value: string
    top?: boolean
}) {
    return (
        <div
            style={{
                height: BLOCK_ROW,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '0 24px',
                borderTop: top ? `2px solid ${INK.line}` : 'none',
                fontSize: 24,
            }}
        >
            <span style={{ color: INK.dim }}>{label}</span>
            <span style={{ color: INK.main, whiteSpace: 'nowrap' }}>
                {value}
            </span>
        </div>
    )
}
