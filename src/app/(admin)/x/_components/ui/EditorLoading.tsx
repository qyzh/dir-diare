import Link from 'next/link'

/** What the editor area shows while content loads, or when it could not. */
export default function EditorLoading({
    backHref,
    backLabel,
    noun,
    error,
}: {
    backHref: string
    backLabel: string
    noun: string
    error?: string | null
}) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
            {error ? (
                <div role="alert" className="max-w-sm">
                    <p className="text-sm text-danger">
                        Couldn&apos;t load this {noun}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-text-mid">
                        {error}
                    </p>
                    <Link
                        href={backHref}
                        className="mt-4 inline-flex min-h-10 items-center text-sm text-accent underline underline-offset-4 hover:text-accent-bright"
                    >
                        Back to {backLabel}
                    </Link>
                </div>
            ) : (
                <div
                    className="flex items-center gap-1.5"
                    role="status"
                    aria-label={`Loading ${noun}`}
                >
                    {[0, 1, 2].map((i) => (
                        <span
                            key={i}
                            className="h-1.5 w-1.5 rounded-full bg-accent-dim motion-safe:animate-pulse"
                            style={{ animationDelay: `${i * 0.2}s` }}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
