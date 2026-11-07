import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { clampSummary } from '@/lib/shared/share-source'
import { SHARE_HOST } from '@/lib/shared/constants'
import { DitherLight, FONT, INK, loadImageFonts } from './_shared'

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

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: 72,
                background: INK.bg,
                fontFamily: FONT.body,
            }}
        >
            <DitherLight
                x={1104}
                y={96}
                rx={460}
                ry={270}
                color={INK.accentDeep}
            />
            <DitherLight x={1104} y={96} rx={180} ry={120} color={INK.accent} />

            {isSite ? (
                <span />
            ) : (
                <span
                    style={{
                        display: 'flex',
                        color: INK.bright,
                        fontFamily: FONT.pixel,
                        fontSize: 34,
                    }}
                >
                    dir<span style={{ color: INK.accent }}>—</span>diare
                </span>
            )}

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    maxWidth: 760,
                }}
            >
                <h1
                    style={{
                        display: 'flex',
                        margin: 0,
                        color: INK.bright,
                        fontFamily: FONT.pixel,
                        fontWeight: 400,
                        fontSize: isSite ? 120 : title.length > 60 ? 50 : 66,
                        lineHeight: isSite ? 0.9 : 1.1,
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
                            margin: '22px 0 0',
                            color: INK.mid,
                            fontSize: 24,
                            lineHeight: 1.45,
                        }}
                    >
                        {summary}
                    </p>
                ) : null}
                <p
                    style={{
                        margin: '32px 0 0',
                        color: INK.dim,
                        fontSize: 20,
                    }}
                >
                    {SHARE_HOST}
                </p>
            </div>
        </div>,
        { width: 1200, height: 630, fonts }
    )
}
