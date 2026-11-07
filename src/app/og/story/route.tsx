import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { parseStoryParams } from '@/lib/shared/share-source'
import { SHARE_HOST } from '@/lib/shared/constants'
import { DitherLight, FONT, INK, LaunchBand, loadImageFonts } from '../_shared'

export const runtime = 'edge'

const WIDTH = 1080
const HEIGHT = 1920
const PAD = 96

const TEXT_WIDTH = WIDTH - PAD * 2
/** The launchpad along the bottom; the words end this far above it. */
const BAND = 456
const BAND_GAP = 48
const LIGHT_X = WIDTH - 180
const LIGHT_Y = 280
/** Lamp opacity: dimmed so the words stay the thing to read. */
const LIGHT_DIM = 0.55
/** Bottom of the sparsest band, as a fraction of the light's radius. */
const LIGHT_REACH = 0.89

/** Longer passages step down so a full 220-character quote still fits. */
function quoteSize(text: string) {
    return text.length <= 70 ? 72 : text.length <= 140 ? 58 : 48
}

const titleSize = (text: string) => (text.length <= 60 ? 88 : 68)

/** Greedy word-wrap line count for a monospace face (0.6em advance). */
function lineCount(text: string, fontSize: number) {
    const perLine = Math.floor(TEXT_WIDTH / (fontSize * 0.6))
    let lines = 1
    let used = 0
    for (const word of text.split(' ')) {
        const need = used ? used + 1 + word.length : word.length
        if (need > perLine && used) {
            lines += 1
            used = word.length
        } else used = need
    }
    return lines
}

/**
 * The light shrinks to the space above the words, so no passage is set
 * over the dither. Short quotes get a large lamp; long ones a small one.
 */
function lightRadius(text: string, by: string, isPost: boolean) {
    const size = isPost ? titleSize(text) : quoteSize(text)
    const words = lineCount(text, size) * size * (isPost ? 1.08 : 1.42)
    const mark = isPost ? 0 : 190
    // Reenie Beanie at 80px fits roughly 30 characters on a line.
    const credit = !by
        ? 0
        : isPost
          ? 36 + lineCount(by, 34) * 49
          : 44 + Math.ceil((by.length + 2) / 30) * 80
    const textTop = HEIGHT - BAND - BAND_GAP - credit - words - mark
    const ry = Math.min(640, (textTop - 48 - LIGHT_Y) / LIGHT_REACH)
    // Too little room for a lamp: leave it out rather than crowd the words.
    return ry < 80 ? null : { rx: ry * 1.34, ry }
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const story = parseStoryParams(searchParams)
    if (!story) {
        return new Response('Missing text', { status: 400 })
    }
    const { kind, text, by } = story
    const fonts = await loadImageFonts()
    const isPost = kind === 'post'
    const light = lightRadius(text, by, isPost)

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: `${PAD}px ${PAD}px ${BAND + BAND_GAP}px`,
                background: INK.bg,
                fontFamily: FONT.body,
            }}
        >
            {light ? (
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: WIDTH,
                        height: HEIGHT,
                        display: 'flex',
                        opacity: LIGHT_DIM,
                    }}
                >
                    <DitherLight
                        x={LIGHT_X}
                        y={LIGHT_Y}
                        rx={light.rx}
                        ry={light.ry}
                        color={INK.accentDeep}
                    />
                    <DitherLight
                        x={LIGHT_X}
                        y={LIGHT_Y}
                        rx={light.rx * 0.4}
                        ry={light.ry * 0.42}
                        color={INK.accentDim}
                    />
                </div>
            ) : null}

            <LaunchBand width={WIDTH} height={BAND} rocketX={WIDTH - 230}>
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        paddingLeft: PAD,
                        paddingBottom: 40,
                    }}
                >
                    <span
                        style={{
                            display: 'flex',
                            color: INK.bright,
                            fontFamily: FONT.pixel,
                            fontSize: 56,
                        }}
                    >
                        dir<span style={{ color: INK.accent }}>—</span>diare
                    </span>
                    <span style={{ color: INK.dim, fontSize: 28 }}>
                        {SHARE_HOST}
                    </span>
                </div>
            </LaunchBand>

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {isPost ? null : (
                    <span
                        style={{
                            color: INK.accent,
                            fontFamily: FONT.pixel,
                            fontSize: 300,
                            lineHeight: 0.9,
                            height: 190,
                        }}
                    >
                        “
                    </span>
                )}
                <p
                    style={{
                        margin: 0,
                        color: INK.bright,
                        fontFamily: isPost ? FONT.pixel : FONT.body,
                        fontSize: isPost ? titleSize(text) : quoteSize(text),
                        lineHeight: isPost ? 1.08 : 1.42,
                        whiteSpace: 'pre-wrap',
                    }}
                >
                    {text}
                </p>
                {by ? (
                    <p
                        style={{
                            margin: isPost ? '36px 0 0' : '44px 0 0',
                            color: isPost ? INK.mid : INK.accent,
                            fontFamily: isPost ? FONT.body : FONT.hand,
                            fontSize: isPost ? 34 : 80,
                            lineHeight: isPost ? 1.45 : 1,
                        }}
                    >
                        {isPost ? by : `— ${by}`}
                    </p>
                ) : null}
            </div>
        </div>,
        {
            width: WIDTH,
            height: HEIGHT,
            headers: {
                'cache-control':
                    'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400',
            },
            fonts,
        }
    )
}
