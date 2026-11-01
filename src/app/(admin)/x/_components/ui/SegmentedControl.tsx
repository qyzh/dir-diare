'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export interface SegmentOption<T extends string> {
    value: T
    label: string
    count?: number
    activeTone?: 'accent' | 'success' | 'neutral'
    icon?: React.ReactNode
}

interface SegmentedControlProps<T extends string> {
    options: SegmentOption<T>[]
    value: T
    onChange: (value: T) => void
    ariaLabel?: string
    className?: string
}

export default function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    className = '',
}: SegmentedControlProps<T>) {
    const barRef = useRef<HTMLDivElement>(null)
    const pillRef = useRef<HTMLSpanElement>(null)
    const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
    const [mounted, setMounted] = useState(false)

    const activeIndex = options.findIndex((o) => o.value === value)

    const moveTo = (tab: HTMLButtonElement | null, animate: boolean) => {
        const pill = pillRef.current
        if (!pill || !tab) return
        if (!animate) {
            const prev = pill.style.transition
            pill.style.transition = 'none'
            pill.style.transform = `translateX(${tab.offsetLeft}px)`
            pill.style.width = `${tab.offsetWidth}px`
            void pill.offsetWidth
            pill.style.transition = prev
        } else {
            pill.style.transform = `translateX(${tab.offsetLeft}px)`
            pill.style.width = `${tab.offsetWidth}px`
        }
    }

    useLayoutEffect(() => {
        const tab = tabRefs.current.get(value)
        if (tab) moveTo(tab, false)
        setMounted(true)
    }, [value, options])

    useEffect(() => {
        const onResize = () => {
            const tab = tabRefs.current.get(value)
            if (tab) moveTo(tab, false)
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [value])

    const activeOption = options.find((o) => o.value === value)
    const tone = activeOption?.activeTone ?? 'accent'
    const toneVars = (
        tone === 'success'
            ? {
                  '--tabs-text-active': 'var(--color-success-bright)',
                  '--tabs-pill-bg': 'var(--color-success-bg)',
                  '--tabs-pill-border': 'var(--color-success-line)',
              }
            : tone === 'neutral'
              ? {
                    '--tabs-text-active': 'var(--color-text-mid)',
                    '--tabs-pill-bg': 'var(--color-bg-hover)',
                    '--tabs-pill-border': 'var(--color-line)',
                }
              : {
                    '--tabs-text-active': 'var(--color-accent)',
                    '--tabs-pill-bg': 'var(--color-bg-hover)',
                    '--tabs-pill-border': 'var(--color-accent-dim)',
                }
    ) as React.CSSProperties

    return (
        <div
            ref={barRef}
            role="group"
            aria-label={ariaLabel}
            className={`t-tabs ${className}`}
            style={toneVars}
        >
            <span
                ref={pillRef}
                className="t-tabs-pill"
                aria-hidden="true"
                style={{
                    opacity: mounted ? 1 : 0,
                    borderColor: (toneVars as Record<string, string>)[
                        '--tabs-pill-border'
                    ],
                    background: (toneVars as Record<string, string>)[
                        '--tabs-pill-bg'
                    ],
                }}
            />
            {options.map((option) => {
                const active = option.value === value
                return (
                    <button
                        key={option.value}
                        ref={(el) => {
                            if (el) tabRefs.current.set(option.value, el)
                            else tabRefs.current.delete(option.value)
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-pressed={active}
                        data-active={active}
                        onClick={() => onChange(option.value)}
                        className="t-tab inline-flex items-center gap-1.5"
                    >
                        {option.icon}
                        {option.label}
                        {typeof option.count === 'number' && (
                            <span className="text-[10px] tabular-nums opacity-70">
                                {option.count}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
