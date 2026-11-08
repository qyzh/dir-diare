import { ADVANCE, fitText } from '@/lib/shared/story-image'
import { FONT, INK, Signature, STORY, StoryFrame, svgDataUrl } from '../_shared'

const { width: W, pad: PAD } = STORY
const PAGE_TOP = 300
const PAGE_HEIGHT = 1240
/** The margin rule, and where the handwriting starts to its right. */
const MARGIN = PAD + 40
const TEXT_LEFT = PAD + 80
const TEXT_WIDTH = W - TEXT_LEFT - (PAD - 10)
/** Room the words may take, leaving a line or two for the speaker. */
const TEXT_ROOM = 1060

/** Handwriting steps down for longer quotes; `line` is also the ruling. */
const HAND_STEPS = [
    { size: 132, line: 118 },
    { size: 112, line: 100 },
    { size: 96, line: 86 },
    { size: 84, line: 76 },
    { size: 72, line: 66 },
] as const

/** One ruled line, at the bottom of a `line`-tall tile across the page. */
function ruling(line: number) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${line}" shape-rendering="crispEdges"><path d="M0 ${line - 1}H${W}" stroke="${INK.line}" stroke-width="2"/></svg>`
    return `url(${svgDataUrl(svg)})`
}

interface QuoteStoryProps {
    text: string
    by: string
    date: string
}

/**
 * A quote written out by hand on a ruled page, the speaker typed under it.
 * Selected passages from posts use it too, with the post's title as `by`.
 */
export function QuoteStory({ text, by, date }: QuoteStoryProps) {
    const hand = fitText(text, TEXT_WIDTH, ADVANCE.hand, HAND_STEPS, TEXT_ROOM)
    // Baselines sit just above each ruled line.
    const drop = Math.round(hand.line * 0.25)

    return (
        <StoryFrame>
            {date ? (
                <span
                    style={{
                        position: 'absolute',
                        left: PAD,
                        top: 200,
                        color: INK.muted,
                        fontSize: 28,
                    }}
                >
                    kept {date}
                </span>
            ) : null}
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: PAGE_TOP,
                    width: W,
                    height: PAGE_HEIGHT,
                    backgroundImage: ruling(hand.line),
                    backgroundSize: `${W}px ${hand.line}px`,
                    backgroundRepeat: 'repeat',
                    opacity: 0.8,
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: MARGIN,
                    top: PAGE_TOP,
                    width: 3,
                    height: PAGE_HEIGHT,
                    background: INK.accentDeep,
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: TEXT_LEFT,
                    top: PAGE_TOP + drop,
                    width: TEXT_WIDTH,
                    display: 'flex',
                    flexDirection: 'column',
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
                    <span
                        style={{
                            marginTop: Math.round(hand.line * 0.45),
                            color: INK.dim,
                            fontSize: 34,
                            lineHeight: 1.45,
                        }}
                    >
                        — {by}
                    </span>
                ) : null}
            </div>
            <Signature />
        </StoryFrame>
    )
}
