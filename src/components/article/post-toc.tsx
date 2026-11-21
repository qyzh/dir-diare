'use client'

import { useEffect, useState } from 'react'
import { useTocPrint } from './use-toc-print'

interface Heading {
    id: string
    text: string
    level: number
}

export default function PostTOC() {
    const [headings, setHeadings] = useState<Heading[]>([])
    const [activeId, setActiveId] = useState<string>('')
    const { detailsRef, navRef, onSummaryClick, onToggle } = useTocPrint()

    useEffect(() => {
        let observer: IntersectionObserver | undefined

        const timeoutId = setTimeout(() => {
            const elements = Array.from(
                document.querySelectorAll<HTMLElement>(
                    '.journal-article-body h2, .journal-article-body h3'
                )
            ).filter((el) => el.id)

            setHeadings(
                elements.map((el) => ({
                    id: el.id,
                    text: el.textContent || '',
                    level: parseInt(el.tagName.replace('H', '')),
                }))
            )

            observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            setActiveId(entry.target.id)
                        }
                    })
                },
                {
                    rootMargin: '-10% 0px -80% 0px',
                    threshold: 0,
                }
            )

            elements.forEach((el) => observer?.observe(el))
        }, 100)

        return () => {
            clearTimeout(timeoutId)
            observer?.disconnect()
        }
    }, [])

    if (headings.length < 2) return null

    const activeIndex = headings.findIndex((h) => h.id === activeId)

    return (
        <details
            ref={detailsRef}
            onToggle={onToggle}
            className="toc-rail mt-6 border-b border-dashed border-line pb-4"
        >
            <summary
                onClick={onSummaryClick}
                className="flex cursor-pointer select-none list-none items-center gap-2 py-1 [&::-webkit-details-marker]:hidden"
            >
                <span
                    className="text-[24px] leading-none text-accent"
                    style={{ fontFamily: 'var(--font-reenie-beanie), cursive' }}
                >
                    jump to a section
                </span>
                {/* The arrow runs from the note toward the list, as in "more like this". */}
                <svg
                    aria-hidden
                    viewBox="0 0 38 22"
                    className="mt-2 h-[22px] w-[38px] fill-none stroke-accent-dim stroke-[1.4] [stroke-linecap:round] [stroke-linejoin:round]"
                >
                    <path d="M2 4C10 1 22 4 31 15" />
                    <path d="M24 15L31 16L31 8" />
                </svg>
                <span className="ml-auto text-[12px] tabular-nums text-text-muted">
                    {headings.length} sections
                </span>
                <span
                    aria-hidden="true"
                    className="toc-rail-sign w-[18px] text-center text-[13px] text-text-muted"
                />
            </summary>
            <nav
                ref={navRef}
                aria-label="Table of contents"
                className="relative mt-2.5"
            >
                <ol className="m-0 list-none p-0">
                    {headings.map((heading, index) => {
                        const state =
                            index === activeIndex
                                ? 'active'
                                : index < activeIndex
                                  ? 'passed'
                                  : 'next'
                        return (
                            <li
                                key={heading.id}
                                className="toc-rail-item"
                                data-level={heading.level}
                                data-state={state}
                            >
                                <a
                                    href={`#${heading.id}`}
                                    className="toc-rail-link"
                                    aria-current={
                                        state === 'active'
                                            ? 'location'
                                            : undefined
                                    }
                                    title={heading.text}
                                >
                                    {heading.text}
                                </a>
                            </li>
                        )
                    })}
                </ol>
                <span aria-hidden="true" className="toc-rail-caret">
                    ▌
                </span>
            </nav>
        </details>
    )
}
