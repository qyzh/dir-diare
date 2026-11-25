import Link from 'next/link'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

export default function UnauthorizedPage() {
    return (
        <div className="flex min-h-[calc(100svh-9rem)] flex-col items-center justify-center text-center">
            {/* The gate is drawn on the canvas behind the page; this keeps its room. */}
            <div
                data-dune-ring
                aria-hidden="true"
                className="mb-6 size-24 shrink-0"
            />
            <div data-dune-clear className="px-6 py-3">
                <TStagger delay={80}>
                    <TStaggerLine index={1} className="mb-3 block">
                        <h1 className="m-0 font-serif text-[clamp(2.25rem,6vw,3.5rem)] leading-tight font-normal text-text-bright">
                            Unauthorized
                        </h1>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="mb-6 block text-base font-normal text-text-mid"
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
        </div>
    )
}
