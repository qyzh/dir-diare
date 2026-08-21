'use client'

export interface SegmentOption<T extends string> {
    value: T
    label: string
    count?: number
}

interface SegmentedControlProps<T extends string> {
    options: SegmentOption<T>[]
    value: T
    onChange: (value: T) => void
    ariaLabel?: string
    className?: string
}

/**
 * Tap-friendly segmented filter control. Wraps on narrow screens so every
 * option stays reachable; 36px minimum touch height.
 */
export default function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    className = '',
}: SegmentedControlProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={`inline-flex flex-wrap items-center border border-line bg-bg-card ${className}`}
        >
            {options.map((option) => {
                const active = option.value === value
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(option.value)}
                        className={[
                            'flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3.5 py-1.5',
                            'font-mono text-[11px] tracking-[0.08em] uppercase transition-colors duration-150',
                            active
                                ? 'bg-bg-hover text-accent'
                                : 'text-text-dim hover:bg-bg hover:text-text-mid',
                        ].join(' ')}
                    >
                        {option.label}
                        {typeof option.count === 'number' && (
                            <span
                                className={`text-[10px] tabular-nums ${
                                    active
                                        ? 'text-accent/80'
                                        : 'text-text-muted'
                                }`}
                            >
                                {option.count}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
