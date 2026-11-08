import {
    ADVANCE,
    fitText,
    HORIZON_BARS,
    horizonWaveform,
    PLAYHEAD_BAR,
    splitSongCredit,
} from '@/lib/shared/story-image'
import { FONT, gridTile, INK, Signature, STORY, StoryFrame } from '../_shared'

const { width: W, pad: PAD } = STORY
const TEXT_WIDTH = W - PAD * 2
const LYRIC_TOP = 300
const BAND_TOP = 1020
const BAND_HEIGHT = 400
const CELL = W / HORIZON_BARS
const BAR_UNIT = CELL * 2

const LYRIC_STEPS = [
    { size: 62, line: 90 },
    { size: 54, line: 78 },
    { size: 48, line: 70 },
    { size: 42, line: 61 },
] as const

const TITLE_STEPS = [
    { size: 72, line: 80 },
    { size: 56, line: 64 },
    { size: 44, line: 52 },
] as const

/** The song's name when there is no lyric to show above the waveform. */
const ALONE_STEPS = [
    { size: 110, line: 114 },
    { size: 92, line: 96 },
    { size: 76, line: 80 },
] as const

interface SongStoryProps {
    /** The lyric, or the title when the song has none. */
    text: string
    /** `title — singer`. */
    by: string
}

/**
 * A song as a waveform running across the frame like a horizon, the
 * playhead stopped at "this part", the lyric above and the song below.
 * A song without a lyric puts its name above the waveform instead.
 * The bars come from the title and singer, as on `/m`.
 */
export function SongStory({ text, by }: SongStoryProps) {
    const { title, singer } = splitSongCredit(by)
    const name = title || text
    const hasLyric = text !== name
    const lyric = fitText(
        text,
        TEXT_WIDTH,
        ADVANCE.body,
        LYRIC_STEPS,
        BAND_TOP - 100 - LYRIC_TOP
    )
    const heading = fitText(
        `${name} ${singer}`,
        TEXT_WIDTH,
        ADVANCE.pixel,
        TITLE_STEPS,
        TITLE_STEPS[0].line * 2
    )
    const alone = fitText(
        name,
        TEXT_WIDTH,
        ADVANCE.pixel,
        ALONE_STEPS,
        BAND_TOP - 220 - LYRIC_TOP
    )
    const bars = horizonWaveform(name, singer)

    return (
        <StoryFrame>
            {hasLyric ? (
                <span
                    style={{
                        position: 'absolute',
                        left: PAD,
                        top: LYRIC_TOP,
                        width: TEXT_WIDTH,
                        color: INK.bright,
                        fontSize: lyric.size,
                        fontStyle: 'italic',
                        lineHeight: `${lyric.line}px`,
                    }}
                >
                    {text}
                </span>
            ) : (
                // No lyric: the song itself takes the lyric's place.
                <div
                    style={{
                        position: 'absolute',
                        left: PAD,
                        top: LYRIC_TOP,
                        width: TEXT_WIDTH,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 36,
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
                        <span style={{ color: INK.dim, fontSize: 40 }}>
                            {singer}
                        </span>
                    ) : null}
                </div>
            )}

            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: BAND_TOP,
                    width: W,
                    height: BAND_HEIGHT,
                    display: 'flex',
                    borderTop: `2px solid ${INK.line}`,
                    borderBottom: `2px solid ${INK.line}`,
                    backgroundImage: gridTile(CELL, 0.55),
                    backgroundSize: `${CELL}px ${CELL}px`,
                    backgroundRepeat: 'repeat',
                }}
            >
                {bars.map((level, i) => {
                    const height = Math.round(level * BAR_UNIT)
                    return (
                        <div
                            key={i}
                            style={{
                                position: 'absolute',
                                left: i * CELL + 1,
                                top: Math.round((BAND_HEIGHT - 4 - height) / 2),
                                width: CELL - 3,
                                height,
                                background:
                                    i < PLAYHEAD_BAR
                                        ? INK.accent
                                        : i === PLAYHEAD_BAR
                                          ? INK.accentBright
                                          : INK.lineStrong,
                            }}
                        />
                    )
                })}
                <div
                    style={{
                        position: 'absolute',
                        left: PLAYHEAD_BAR * CELL - 1,
                        top: 0,
                        width: 3,
                        height: BAND_HEIGHT - 4,
                        background: INK.bright,
                    }}
                />
            </div>
            {hasLyric ? (
                <span
                    style={{
                        position: 'absolute',
                        left: PLAYHEAD_BAR * CELL + 20,
                        top: BAND_TOP - 92,
                        color: INK.accent,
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
                        top: BAND_TOP + BAND_HEIGHT + 48,
                        width: TEXT_WIDTH,
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'baseline',
                    }}
                >
                    <span
                        style={{
                            color: INK.bright,
                            fontFamily: FONT.pixel,
                            fontSize: heading.size,
                            lineHeight: `${heading.line}px`,
                            marginRight: 24,
                        }}
                    >
                        {name}
                    </span>
                    {singer ? (
                        <span style={{ color: INK.dim, fontSize: 36 }}>
                            {singer}
                        </span>
                    ) : null}
                </div>
            ) : null}
            <Signature />
        </StoryFrame>
    )
}
