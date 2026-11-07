import './global.css'
import type { Metadata } from 'next'
import { Pixelify_Sans, Courier_Prime, Reenie_Beanie } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import Providers from '@/components/shell/providers'
import { SITE_URL } from '@/lib/shared/constants'

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: 'Dir-diare',
        template: '%s | Dir-diare',
    },
    description:
        'My Dir - My little space on internet, place to share my thoughts and ideas',
    openGraph: {
        images: [{ url: `${SITE_URL}/og?title=Dir-diare` }],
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
