import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'

export const runtime = 'edge'

function clamp(raw: string | null, max: number): string | null {
    if (!raw) return null
    const t = raw.trim().replace(/\s+/g, ' ')
    if (!t) return null
    if (t.length <= max) return t
    const sliced = t.slice(0, max)
    const lastSpace = sliced.lastIndexOf(' ')
    const cut = lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced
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
    const kindParam = searchParams.get('kind')
    const kind =
        kindParam === 'song' ? 'song' : kindParam === 'post' ? 'post' : 'quote'
    const rawText = searchParams.get('text')?.trim() ?? ''
    const rawBy = searchParams.get('by')?.trim() ?? ''
    const rawId = searchParams.get('id')?.trim() ?? ''
    const rawPath = searchParams.get('path')?.trim() ?? ''

    if (!rawText) {
        return new Response('Missing text', { status: 400 })
    }

    const max = kind === 'song' ? 140 : kind === 'post' ? 160 : 220
    const text = clamp(rawText, max) ?? rawText.trim().replace(/\s+/g, ' ')
    const by = rawBy ? (clamp(rawBy, 120) ?? rawBy) : ''
    const idLabel = rawId ? rawId.slice(0, 24) : ''
    const fontData = await getPixelifyFont()
    const shortPath = rawPath
        ? rawPath.startsWith('/')
            ? rawPath
            : `/${rawPath}`
        : kind === 'song'
          ? `/m#${rawId}`
          : kind === 'post'
            ? `/w/${rawId}`
            : `/n#${rawId}`

    return new ImageResponse(
        <div
            style={{
                background: '#1e1e1e',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                padding: 36,
            }}
        >
            <div
                style={{
                    flex: 1,
                    border: '1px dashed #3f3f3f',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: 56,
                    justifyContent: 'space-between',
                }}
            >
                <p
                    style={{
                        color: '#4a4540',
                        fontSize: 20,
                        margin: 0,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        fontFamily: 'monospace',
                    }}
                >
                    dir-diare
                </p>

                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 28,
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 12,
                        }}
                    >
                        <span
                            style={{
                                color: 'rgba(196,170,126,0.35)',
                                fontSize: 72,
                                lineHeight: 1,
                                fontFamily: fontData
                                    ? '"Pixelify Sans"'
                                    : 'serif',
                            }}
                        >
                            “
                        </span>
                        <p
                            style={{
                                color: '#c9c7c4',
                                fontSize: text.length > 160 ? 38 : 46,
                                lineHeight: 1.35,
                                fontFamily: fontData
                                    ? '"Pixelify Sans"'
                                    : 'serif',
                                fontWeight: 400,
                                margin: 0,
                                whiteSpace: 'pre-wrap',
                            }}
                        >
                            {text}
                        </p>
                        <span
                            style={{
                                color: 'rgba(196,170,126,0.35)',
                                fontSize: 72,
                                lineHeight: 1,
                                fontFamily: fontData
                                    ? '"Pixelify Sans"'
                                    : 'serif',
                                textAlign: 'right',
                            }}
                        >
                            ”
                        </span>
                    </div>
                    {by ? (
                        <p
                            style={{
                                color: '#a3a3a3',
                                fontSize: 22,
                                margin: 0,
                                fontFamily: 'monospace',
                                letterSpacing: '0.04em',
                                lineHeight: 1.4,
                            }}
                        >
                            — {by}
                        </p>
                    ) : null}
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 14,
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            height: 1,
                            borderTop: '1px dashed #3f3f3f',
                        }}
                    />
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                        }}
                    >
                        <p
                            style={{
                                color: '#7a7268',
                                fontSize: 18,
                                margin: 0,
                                fontFamily: 'monospace',
                                letterSpacing: '0.05em',
                            }}
                        >
                            dir.kyxis.my.id
                        </p>
                        {rawId ? (
                            <p
                                style={{
                                    color: '#666666',
                                    fontSize: 16,
                                    margin: 0,
                                    fontFamily: 'monospace',
                                    letterSpacing: '0.06em',
                                }}
                            >
                                {shortPath}
                            </p>
                        ) : null}
                    </div>
                    {idLabel ? (
                        <p
                            style={{
                                color: '#3f3f3f',
                                fontSize: 13,
                                margin: 0,
                                fontFamily: 'monospace',
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase',
                            }}
                        >
                            {kind} · {idLabel}
                        </p>
                    ) : null}
                </div>
            </div>
        </div>,
        {
            width: 1080,
            height: 1920,
            headers: {
                'cache-control':
                    'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400',
            },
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
