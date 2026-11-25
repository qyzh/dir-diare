import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { clampSummary } from '@/lib/shared/share-source'
import { SHARE_HOST } from '@/lib/shared/constants'
import {
    buildSurveyLandSvg,
    CornerBrackets,
    DitherLight,
    FONT,
    INK,
    loadImageFonts,
    PixelStar,
    Starfield,
    Wordmark,
} from './_shared'

export const runtime = 'edge'

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const title =
        (searchParams.get('title') || 'Dir-diare').trim() || 'Dir-diare'
    // The site-wide card (layout metadata) shows the wordmark as its title.
    const isSite = title.toLowerCase() === 'dir-diare'
    const summary = isSite
        ? 'A personal journal. Notes on building things, reading things, and the slow accumulation of days.'
        : clampSummary(searchParams.get('summary'))
    const fonts = await loadImageFonts()
    const land = buildSurveyLandSvg({
        width: 1200,
        height: 340,
        landScale: 2,
        reticle: true,
        contourBoost: 1.4,
        showPins: true,
    })

    return new ImageResponse(
        <div
            style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '56px 64px',
                background: INK.bg,
                fontFamily: FONT.body,
            }}
        >
            <DitherLight
                x={1020}
                y={120}
                rx={440}
                ry={280}
                color={INK.accentDeep}
                cell={6}
                gamma={1.6}
            />
            <DitherLight
                x={1020}
                y={120}
                rx={160}
                ry={120}
                color={INK.accent}
                cell={6}
                gamma={1.5}
            />
            <Starfield
                width={1200}
                height={400}
                clearRect={{ x1: 48, y1: 60, x2: 760, y2: 460 }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
                src={land.svg}
                width={land.width}
                height={land.height}
                style={{
                    position: 'absolute',
                    left: 160,
                    bottom: 0,
                    opacity: 0.78,
                }}
            />
            <CornerBrackets
                width={1200}
                height={630}
                inset={28}
                len={24}
                stroke={2}
            />

            {isSite ? <span /> : <Wordmark size={36} />}

            <div
                style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    maxWidth: 740,
                }}
            >
                <h1
                    style={{
                        display: 'flex',
                        margin: 0,
                        color: INK.bright,
                        fontFamily: FONT.pixel,
                        fontWeight: 400,
                        fontSize: isSite ? 120 : title.length > 52 ? 50 : 64,
                        lineHeight: isSite ? 0.9 : 1.08,
                    }}
                >
                    {isSite ? (
                        <>
                            dir<span style={{ color: INK.accent }}>—</span>
                            diare
                        </>
                    ) : (
                        title
                    )}
                </h1>
                {summary ? (
                    <p
                        style={{
                            margin: '18px 0 0',
                            color: INK.mid,
                            fontSize: 22,
                            lineHeight: 1.4,
                        }}
                    >
                        {summary}
                    </p>
                ) : null}
            </div>

            <div
                style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    color: INK.accent,
                    fontSize: 19,
                }}
            >
                <PixelStar size={14} color={INK.accent} />
                <span>{SHARE_HOST}</span>
            </div>
        </div>,
        {
            width: 1200,
            height: 630,
            headers: {
                'cache-control':
                    'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400',
            },
            fonts,
        }
    )
}
