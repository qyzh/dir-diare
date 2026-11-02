import type { Metadata } from 'next'
import { DuneField } from '@/components/dune-field'

export const metadata: Metadata = {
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
