import Link from 'next/link'
import { TStagger, TStaggerLine } from '@/components/t-stagger'

export default function UnauthorizedPage() {
    return (
        <div className="container mx-auto px-4 py-8 text-center">
            <TStagger delay={80}>
                <TStaggerLine
                    index={1}
                    className="text-4xl font-bold mb-4 block"
                >
                    Unauthorized
                </TStaggerLine>
                <TStaggerLine
                    index={2}
                    className="text-xl mb-8 block font-normal text-text-mid"
                >
                    You are not authorized to view this page.
                </TStaggerLine>
            </TStagger>
            <Link
                href="/"
                className="inline-flex rounded-full border border-line bg-bg-card px-6 py-2.5 text-sm text-text-mid transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:border-accent hover:text-accent"
            >
                Go back home
            </Link>
        </div>
    )
}
