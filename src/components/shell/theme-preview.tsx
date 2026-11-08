import type { ThemeId } from '@/lib/shared/themes'

const ROWS = [
    ['Jun 3', 'Self-Preservation Mechanism'],
    ['Jun 18', 'Mending beli Rokok???'],
    ['Jun 10', 'Monet, Not Money'],
]

/**
 * A miniature of the home page painted in one theme. `data-theme` scopes the
 * palette to this card, so it shows the theme without changing the page.
 * Sizes are in container units, so the card scales as one picture.
 */
export function ThemePreview({ theme }: { theme: ThemeId }) {
    return (
        <div
            data-theme={theme}
            aria-hidden
            className="@container relative h-full w-full select-none overflow-hidden bg-bg text-left font-body text-text-main"
        >
            <div className="flex items-center justify-between border-b border-line/60 bg-bg-header px-[4cqw] py-[1.8cqw]">
                <span className="font-serif text-[3.2cqw] leading-none text-text-bright">
                    d<span className="text-accent">—</span>d
                </span>
                <span className="flex gap-[1.2cqw] text-[1.9cqw] leading-none text-text-mid">
                    {['Journal', 'Quotes', 'Projects', 'About'].map(
                        (label, i) => (
                            <span
                                key={label}
                                className={
                                    i === 0
                                        ? 'border border-accent/30 bg-bg-card px-[0.9cqw] py-[0.6cqw] text-accent'
                                        : 'border border-transparent px-[0.9cqw] py-[0.6cqw]'
                                }
                            >
                                [{label}]
                            </span>
                        )
                    )}
                </span>
            </div>

            <div className="theme-preview-grid relative px-[9cqw] pt-[6cqw]">
                <div className="font-serif text-[8.5cqw] leading-none text-text-bright">
                    dir<span className="text-accent">—</span>diare
                </div>
                <p className="mt-[2.4cqw] max-w-[52cqw] text-[1.9cqw] leading-[1.6] text-text-dim">
                    A personal space — part journal, part notebook, part
                    archive. Written slowly, published irregularly.
                </p>
                <div className="mt-[2.6cqw] flex gap-[1.4cqw] text-[1.7cqw] leading-none">
                    <span className="border border-accent/40 bg-bg-card px-[1.4cqw] py-[1cqw] text-accent">
                        [ read the journal ]
                    </span>
                    <span className="border border-line px-[1.4cqw] py-[1cqw] text-text-mid">
                        [ about ]
                    </span>
                </div>
            </div>

            <div className="mx-[9cqw] mt-[3.6cqw] border-t border-line">
                {ROWS.map(([date, title]) => (
                    <div
                        key={title}
                        className="flex items-baseline gap-[2cqw] border-b border-line py-[1.3cqw] text-[1.8cqw] leading-none"
                    >
                        <span className="w-[8cqw] text-text-muted">{date}</span>
                        <span className="font-serif text-text-main">
                            {title}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}
