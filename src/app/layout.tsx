import './global.css'
import type { Metadata, Viewport } from 'next'
import { Pixelify_Sans, Courier_Prime, Reenie_Beanie } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import Providers from '@/components/shell/providers'
import { SITE_URL } from '@/lib/shared/constants'
import {
    buildOgImageUrl,
    DEFAULT_DESCRIPTION,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_WIDTH,
    RSS_ALTERNATE_TYPES,
    SITE_LOCALE,
    SITE_NAME,
} from '@/lib/shared/seo'

const defaultOgImage = buildOgImageUrl({ title: SITE_NAME })

export const viewport: Viewport = {
    themeColor: '#151515',
}

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: SITE_NAME,
        template: `%s | ${SITE_NAME}`,
    },
    description: DEFAULT_DESCRIPTION,
    alternates: {
        types: RSS_ALTERNATE_TYPES,
    },
    openGraph: {
        siteName: SITE_NAME,
        locale: SITE_LOCALE,
        type: 'website',
        images: [
            {
                url: defaultOgImage,
                width: OG_IMAGE_WIDTH,
                height: OG_IMAGE_HEIGHT,
                alt: SITE_NAME,
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        images: [defaultOgImage],
    },
}

const pixelifySans = Pixelify_Sans({
    subsets: ['latin'],
    weight: ['400', '500'],
    variable: '--font-pixel',
    display: 'swap',
})

const courierPrime = Courier_Prime({
    subsets: ['latin'],
    weight: ['400', '700'],
    style: ['normal', 'italic'],
    variable: '--font-courier-prime',
    display: 'swap',
})

const reenieBeanie = Reenie_Beanie({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-reenie-beanie',
    display: 'swap',
})

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            data-scroll-behavior="smooth"
            className={`scroll-smooth bg-bg ${pixelifySans.variable} ${courierPrime.variable} ${reenieBeanie.variable}`}
        >
            <body className="antialiased" suppressHydrationWarning>
                <Providers>{children}</Providers>
                <SpeedInsights />
                <Analytics />
            </body>
        </html>
    )
}
