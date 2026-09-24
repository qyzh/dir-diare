import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'

export const runtime = 'edge'

function clampSummary(raw: string | null): string | null {
    if (!raw) return null
    const t = raw.trim().replace(/\s+/g, ' ')
    if (!t) return null
    if (t.length <= 140) return t
    const sliced = t.slice(0, 140)
    const lastSpace = sliced.lastIndexOf(' ')
    const cut = lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced
    return cut + '\u2026'
}

let pixelifyData: ArrayBuffer | null = null

async function getPixelifyFont(): Promise<ArrayBuffer | null> {
    if (pixelifyData) return pixelifyData
    try {
        const res = await fetch(
            'https://fonts.gstatic.com/s/pixelifysans/v3/CHy2V-3HFUT7aC4iv1TxGDR9DHEserHN25py2TTp0H1Y.ttf'
        )
        if (res.ok) pixelifyData = await res.arrayBuffer()
    } catch {}
    return pixelifyData
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const title =
        (searchParams.get('title') || 'Dir-diare').trim() || 'Dir-diare'
    const summary = clampSummary(searchParams.get('summary'))
    const hasSummary = !!summary
    const fontData = await getPixelifyFont()

    return new ImageResponse(
        <div
            style={{
                background: '#121212',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '80px',
                fontFamily: 'serif',
            }}
        >
            <p
                style={{
                    color: '#4a4540',
                    fontSize: 18,
                    margin: 0,
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                }}
            >
                dir-diare
            </p>
            <h1
                style={{
                    color: '#ede8e0',
                    fontSize: title.length > 60 ? 48 : 64,
                    fontFamily: fontData ? '"Pixelify Sans"' : 'serif',
                    fontWeight: 400,
                    margin: '16px 0 0',
                    lineHeight: 1.15,
                    maxWidth: '900px',
                    display: '-webkit-box',
                    overflow: 'hidden',
                }}
            >
                {title}
            </h1>
            {hasSummary ? (
                <p
                    style={{
                        color: '#9a9590',
                        fontSize: 20,
                        margin: '20px 0 0',
                        lineHeight: 1.45,
                        maxWidth: '860px',
                        display: '-webkit-box',
                        overflow: 'hidden',
                    }}
                >
                    {summary}
                </p>
            ) : null}
            <div
                style={{
                    width: '100%',
                    height: '1px',
                    background: '#2e2b25',
                    marginTop: hasSummary ? '32px' : '48px',
                }}
            />
            <p
                style={{
                    color: '#7a7268',
                    fontSize: 16,
                    margin: '16px 0 0',
                    fontFamily: 'monospace',
                    letterSpacing: '0.05em',
                }}
            >
                dir.kyxis.my.id
            </p>
        </div>,
        {
            width: 1200,
            height: 630,
            fonts: fontData
                ? [
                      {
                          name: 'Pixelify Sans',
                          data: fontData,
                          weight: 400 as const,
                          style: 'normal' as const,
                      },
                  ]
                : undefined,
        }
    )
}
