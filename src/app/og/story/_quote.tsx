import { ADVANCE, fitText } from '@/lib/shared/story-image'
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
const QUOTE_PAD = 84
const BAR_WIDTH = 4
const BAR_GAP = 32
const TEXT_WIDTH = W - QUOTE_PAD * 2 - BAR_WIDTH - BAR_GAP

/**
 * Larger handwriting steps so short and medium quotes fill the nocturnal
 * frame boldly while long passages still fit comfortably above the signature.
 */
const HAND_STEPS = [
    { size: 184, line: 158 },
    { size: 156, line: 134 },
    { size: 136, line: 118 },
    { size: 118, line: 102 },
    { size: 102, line: 90 },
] as const

/** Dotted pixel rule at the bottom of each `line`-tall band across the quote box. */
function dotRule(line: number) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="${line}" shape-rendering="crispEdges"><rect x="0" y="${line - 2}" width="3" height="2" fill="${INK.lineStrong}"/></svg>`
    return `url(${svgDataUrl(svg)})`
}

interface QuoteStoryProps {
    text: string
    by: string
    date: string
}

/**
 * A quote or selected passage set in large handwriting under a stippled
 * starfield with a warm Bayer lamplight behind the vertical accent rule.
 */
export function QuoteStory({ text, by, date }: QuoteStoryProps) {
    const hand = fitText(text, TEXT_WIDTH, ADVANCE.hand, HAND_STEPS, 1040)

    return (
        <StoryFrame>
            <DitherLight
                x={540}
                y={820}
                rx={460}
                ry={440}
                color={INK.accentDeep}
                cell={8}
                gamma={1.7}
            />
            <Starfield
                width={W}
                height={H}
                clearRect={{ x1: 70, y1: 240, x2: 1010, y2: 1580 }}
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
                    top: 108,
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
                    <span>KEPT IN THE MARGIN</span>
                </div>
                <span style={{ color: INK.dim }}>{date || 'NOCTURNE'}</span>
            </div>

            <div
                style={{
                    position: 'absolute',
                    left: QUOTE_PAD,
                    right: QUOTE_PAD,
                    top: 250,
                    height: 1260,
                    backgroundImage: dotRule(hand.line),
                    backgroundSize: `16px ${hand.line}px`,
                    backgroundRepeat: 'repeat',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                }}
            >
                <div style={{ display: 'flex', gap: BAR_GAP }}>
                    <div
                        style={{
                            width: BAR_WIDTH,
                            background: INK.accent,
                            flexShrink: 0,
                            display: 'flex',
                        }}
                    />
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            width: TEXT_WIDTH,
                        }}
                    >
                        <span
                            style={{
                                color: INK.bright,
                                fontFamily: FONT.hand,
                                fontSize: hand.size,
                                lineHeight: `${hand.line}px`,
                            }}
                        >
                            {text}
                        </span>
                        {by ? (
                            <div
                                style={{
                                    marginTop: 44,
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 14,
                                }}
                            >
                                <div style={{ marginTop: 14, display: 'flex' }}>
                                    <PixelStar size={18} color={INK.accent} />
                                </div>
                                <span
                                    style={{
                                        color: INK.accentBright,
                                        fontSize: 38,
                                        lineHeight: 1.35,
                                    }}
                                >
                                    {by}
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <Signature />
        </StoryFrame>
    )
}
