import type { Metadata } from 'next'
import Link from 'next/link'
import { VortexField } from '@/components/scenes/vortex-field'

export const metadata: Metadata = {
    title: 'Not Found',
    robots: { index: false, follow: true },
}

export default function NotFound() {
    return (
        <main className="bg-bg text-text-main font-body relative isolate min-h-svh overflow-hidden flex flex-col justify-end px-[var(--page-pad)] pb-[clamp(3rem,8vh,5rem)]">
            <VortexField />

            <p className="text-[0.65rem] tracking-[0.18em] uppercase text-text-muted mb-6">
                HTTP · 404
            </p>

            <h1 className="font-serif text-[clamp(4rem,14vw,10rem)] not-italic font-normal text-text-bright leading-none m-0 mb-8">
                Not Found
            </h1>

            <div className="w-full h-px bg-line mb-8" />

            <p className="text-sm text-text-dim leading-[1.7] max-w-[44ch] mb-10">
                The page you are looking for either does not exist or you
                don&apos;t have the necessary access.
            </p>

            <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm text-text-dim hover:text-text-main mb-0"
            >
                <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                >
                    <path
                        d="M9 6H3M3 6L6 3M3 6L6 9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
                ./root
            </Link>
        </main>
    )
}
