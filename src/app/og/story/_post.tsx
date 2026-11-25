import { SHARE_HOST } from '@/lib/shared/constants'
import { ADVANCE, fitText } from '@/lib/shared/story-image'
import {
    buildSurveyLandSvg,
    CornerBrackets,
    DitherLight,
    FONT,
    INK,
    PixelStar,
    Starfield,
    STORY,
    StoryFrame,
    svgDataUrl,
    Wordmark,
} from '../_shared'

const { width: W, height: H, pad: PAD } = STORY
const TEXT_TOP = 210
const TEXT_WIDTH = W - PAD * 2
const SUMMARY_WIDTH = 740
const SUMMARY = { size: 33, line: 48 }

const TITLE_STEPS = [
    { size: 106, line: 108 },
    { size: 90, line: 92 },
    { size: 74, line: 78 },
    { size: 62, line: 66 },
] as const

/** Where the land's top edge may sit: below the words, above the bottom plaque. */
const LAND_TOP_MIN = 680
const LAND_TOP_MAX = 1000
/** Width of the handwritten "you are here". */
const NOTE_WIDTH = 230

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
 * A post or project as a stippled nocturne survey map: starfield above the
 * ridges, Bayer lamplight behind the tallest gold pin with a pixel reticle,
 * "you are here" written beside it, and a floating metadata plaque below.
 */
export function PostStory({ title, summary, path, date }: PostStoryProps) {
    const heading = fitText(title, TEXT_WIDTH, ADVANCE.pixel, TITLE_STEPS, 400)
    const summaryLines = summary
        ? fitText(summary, SUMMARY_WIDTH, ADVANCE.body, [SUMMARY], Infinity)
              .lines
        : 0
    const textBottom =
        TEXT_TOP +
        heading.height +
        (summaryLines ? 34 + summaryLines * SUMMARY.line : 0)
    const {
        svg,
        width: landW,
        height: landH,
        pin,
    } = buildSurveyLandSvg({
        width: W,
        height: 860,
        landScale: 2.5,
        reticle: true,
        contourBoost: 1.4,
        poolScale: 1.3,
    })
    const landTop = Math.round(
        Math.min(
            LAND_TOP_MAX,
            Math.max(LAND_TOP_MIN, textBottom + 70 - pin.top)
        )
    )
    const noteLeft = pin.x + 42 + NOTE_WIDTH < W
    const noteTop = landTop + pin.top - 22

    return (
        <StoryFrame>
            <DitherLight
                x={Math.round(pin.x)}
                y={landTop + 140}
                rx={520}
                ry={360}
                color={INK.accentDeep}
                cell={8}
                gamma={1.75}
            />
            <Starfield
                width={W}
                height={1100}
                clearRect={{ x1: 60, y1: 160, x2: 1000, y2: 720 }}
            />
            <CornerBrackets
                width={W}
                height={H}
                inset={48}
                len={34}
                stroke={3}
            />

            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
                src={svg}
                width={landW}
                height={landH}
                style={{ position: 'absolute', left: 0, top: landTop }}
            />

            <div
                style={{
                    position: 'absolute',
                    top: 110,
                    left: PAD,
                    right: PAD,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 22,
                    letterSpacing: '0.12em',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        color: INK.accent,
                    }}
                >
                    <PixelStar size={16} color={INK.accent} />
                    <span>SURVEY // ENTRY</span>
                </div>
                <span style={{ color: INK.dim }}>{date || 'LOG'}</span>
            </div>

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
                            marginTop: 34,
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

            <div
                style={{
                    position: 'absolute',
                    top: noteTop,
                    ...(noteLeft
                        ? { left: pin.x + 44 }
                        : { right: W - pin.x + 44 }),
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: noteLeft ? 'flex-start' : 'flex-end',
                    color: INK.accentBright,
                    fontFamily: FONT.hand,
                    fontSize: 66,
                    lineHeight: 0.9,
                    padding: '4px 10px',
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
                    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="${noteLeft ? 'M66 6C58 36 40 54 12 70M12 70L30 67M12 70L20 54' : 'M14 6C22 36 40 54 68 70M68 70L50 67M68 70L60 54'}" fill="none" stroke="${INK.accentBright}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                )}
                width={80}
                height={80}
                style={{
                    position: 'absolute',
                    top: noteTop + 114,
                    left: noteLeft ? pin.x + 12 : pin.x - 92,
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    left: PAD,
                    right: PAD,
                    bottom: 84,
                    padding: '24px 30px',
                    background: INK.bg,
                    border: `1px solid ${INK.accentDim}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                    }}
                >
                    <Wordmark size={48} />
                    <span style={{ color: INK.dim, fontSize: 23 }}>
                        {SHARE_HOST}
                    </span>
                </div>
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: 8,
                        fontSize: 23,
                    }}
                >
                    <span style={{ color: INK.accentBright }}>
                        {sheetName(path)}
                    </span>
                    <span style={{ color: INK.muted }}>LOC · PIN 05</span>
                </div>
            </div>
        </StoryFrame>
    )
}
