import {
    ADVANCE,
    fitText,
    HORIZON_BARS,
    horizonWaveform,
    PLAYHEAD_BAR,
    splitSongCredit,
} from '@/lib/shared/story-image'
import {
    CornerBrackets,
    DitherLight,
    FONT,
    INK,
    PixelStar,
    Signature,
    Starfield,
    STORY,
    StoryFrame,
    svgDataUrl,
} from '../_shared'

const { width: W, height: H, pad: PAD } = STORY
const TEXT_WIDTH = W - PAD * 2
const LYRIC_TOP = 240
const BAND_TOP = 940
const BAND_HEIGHT = 460
const CELL = TEXT_WIDTH / HORIZON_BARS
const PLAY_X = PAD + PLAYHEAD_BAR * CELL

const LYRIC_STEPS = [
    { size: 60, line: 86 },
    { size: 52, line: 74 },
    { size: 46, line: 66 },
    { size: 40, line: 58 },
] as const

const TITLE_STEPS = [
    { size: 62, line: 68 },
    { size: 52, line: 58 },
    { size: 44, line: 50 },
] as const

/** The song's name when there is no lyric to show above the waveform. */
const ALONE_STEPS = [
    { size: 102, line: 106 },
    { size: 86, line: 90 },
    { size: 72, line: 76 },
] as const

/**
 * Renders the 60-segment LED-pixel brick oscilloscope and playhead beam as
 * one crisp SVG so Satori draws it in a single pass instead of ~700 nodes.
 */
function oscilloscopeSvg(bars: number[]): string {
    const svgPadTop = 12
    const svgHeight = BAND_HEIGHT + svgPadTop * 2
    const brickH = 18
    const gap = 8
    const brickW = Math.max(4, Math.floor(CELL - 5))

    const played: string[] = []
    const current: string[] = []
    const rest: string[] = []

    bars.forEach((level, i) => {
        const count = Math.max(2, level * 2)
        const totalH = count * (brickH + gap) - gap
        const startY = svgPadTop + Math.round((BAND_HEIGHT - totalH) / 2)
        const x = Math.round(PAD + i * CELL + 2)
        const bucket =
            i < PLAYHEAD_BAR ? played : i === PLAYHEAD_BAR ? current : rest
        for (let b = 0; b < count; b++) {
            const y = startY + b * (brickH + gap)
            bucket.push(`M${x} ${y}h${brickW}v${brickH}h-${brickW}z`)
        }
    })

    const px = Math.round(PLAY_X)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${svgHeight}" shape-rendering="crispEdges">
<path fill="${INK.accent}" d="${played.join('')}"/>
<path fill="${INK.accentBright}" d="${current.join('')}"/>
<path fill="${INK.lineStrong}" d="${rest.join('')}"/>
<rect x="${px}" y="${svgPadTop}" width="3" height="${BAND_HEIGHT}" fill="${INK.bright}"/>
<rect x="${px - 6}" y="${svgPadTop - 6}" width="15" height="15" fill="${INK.bg}" stroke="${INK.accentBright}" stroke-width="2"/>
</svg>`
    return svgDataUrl(svg)
}

interface SongStoryProps {
    /** The lyric, or the title when the song has none. */
    text: string
    /** `title — singer`. */
    by: string
}

/**
 * A song as a segmented pixel-brick oscilloscope under a stippled starfield,
 * glowing around the playhead stopped at "this part".
 */
export function SongStory({ text, by }: SongStoryProps) {
    const { title, singer } = splitSongCredit(by)
    const name = title || text
    const hasLyric = text !== name
    const lyric = fitText(text, TEXT_WIDTH, ADVANCE.body, LYRIC_STEPS, 540)
    const heading = fitText(
        name,
        TEXT_WIDTH,
        ADVANCE.pixel,
        TITLE_STEPS,
        TITLE_STEPS[0].line * 2
    )
    const alone = fitText(name, TEXT_WIDTH, ADVANCE.pixel, ALONE_STEPS, 500)
    const bars = horizonWaveform(name, singer)

    return (
        <StoryFrame>
            <DitherLight
                x={Math.round(PLAY_X)}
                y={BAND_TOP + BAND_HEIGHT / 2}
                rx={460}
                ry={340}
                color={INK.accentDeep}
                cell={8}
                gamma={1.65}
            />
            <Starfield
                width={W}
                height={900}
                clearRect={{ x1: 70, y1: 180, x2: 1010, y2: 740 }}
            />
            <CornerBrackets
                width={W}
                height={H}
                inset={48}
                len={34}
                stroke={3}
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
                    <span>OSCILLOSCOPE // 01:42</span>
                </div>
                <span style={{ color: INK.dim }}>60 SEGMENTS</span>
            </div>

            <div
                style={{
                    position: 'absolute',
                    top: LYRIC_TOP,
                    left: PAD,
                    width: TEXT_WIDTH,
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {hasLyric ? (
                    <span
                        style={{
                            color: INK.bright,
                            fontSize: lyric.size,
                            fontStyle: 'italic',
                            lineHeight: `${lyric.line}px`,
                        }}
                    >
                        {`“${text}”`}
                    </span>
                ) : (
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 24,
                        }}
                    >
                        <span
                            style={{
                                color: INK.bright,
                                fontFamily: FONT.pixel,
                                fontSize: alone.size,
                                lineHeight: `${alone.line}px`,
                            }}
                        >
                            {name}
                        </span>
                        {singer ? (
                            <span style={{ color: INK.accent, fontSize: 38 }}>
                                {singer}
                            </span>
                        ) : null}
                    </div>
                )}
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
                src={oscilloscopeSvg(bars)}
                width={W}
                height={BAND_HEIGHT + 24}
                style={{ position: 'absolute', left: 0, top: BAND_TOP - 12 }}
            />

            {hasLyric ? (
                <span
                    style={{
                        position: 'absolute',
                        left: Math.round(PLAY_X + 22),
                        top: BAND_TOP - 76,
                        color: INK.accentBright,
                        fontFamily: FONT.hand,
                        fontSize: 64,
                        transform: 'rotate(-3deg)',
                    }}
                >
                    this part
                </span>
            ) : null}

            {hasLyric ? (
                <div
                    style={{
                        position: 'absolute',
                        left: PAD,
                        top: BAND_TOP + BAND_HEIGHT + 36,
                        width: TEXT_WIDTH,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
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
                        {name}
                    </span>
                    {singer ? (
                        <span style={{ color: INK.accent, fontSize: 32 }}>
                            {singer}
                        </span>
                    ) : null}
                </div>
            ) : null}

            <Signature />
        </StoryFrame>
    )
}
