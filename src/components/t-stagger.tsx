'use client'

import { useEffect, useRef } from 'react'

export function TStagger({
    children,
    className = '',
    delay = 0,
}: {
    children: React.ReactNode
    className?: string
    delay?: number
}) {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const t = window.setTimeout(() => {
            el.classList.remove('is-hiding')
            void el.offsetHeight
            el.classList.add('is-shown')
        }, delay)
        return () => window.clearTimeout(t)
    }, [delay])

    return (
        <div ref={ref} className={`t-stagger ${className}`}>
            {children}
        </div>
    )
}

export function TStaggerLine({
    children,
    index = 1,
    className = '',
}: {
    children: React.ReactNode
    index?: number
    className?: string
}) {
    const mod =
        index === 1
            ? 't-stagger-line--1'
            : index === 2
              ? 't-stagger-line--2'
              : index === 3
                ? 't-stagger-line--3'
                : 't-stagger-line--4'
    return (
        <span className={`t-stagger-line ${mod} ${className}`}>{children}</span>
    )
}
