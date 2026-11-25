import type { Metadata } from 'next'
import { DuneField } from '@/components/scenes/dune-field'

export const metadata: Metadata = {
    title: 'Unauthorized',
    robots: { index: false, follow: false },
}

export default function UnauthorizedLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <>
            <DuneField />
            {children}
        </>
    )
}
