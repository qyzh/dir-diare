'use client'

import { useEffect, useState } from 'react'

interface Heading {
    id: string
    text: string
    level: number
}

export default function PostTOC() {
    const [headings, setHeadings] = useState<Heading[]>([])
    const [activeId, setActiveId] = useState<string>('')

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            const elements = Array.from(
                document.querySelectorAll(
                    '.journal-article-body h2, .journal-article-body h3'
                )
            )
            const extractedHeadings: Heading[] = elements.map((el) => ({
                id: el.id,
                text: el.textContent || '',
                level: parseInt(el.tagName.replace('H', '')),
            }))
            setHeadings(extractedHeadings)

            const observer = new IntersectionObserver(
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

            elements.forEach((el) => {
                if (el.id) observer.observe(el)
            })

            return () => observer.disconnect()
        }, 100)

        return () => clearTimeout(timeoutId)
    }, [])

    if (headings.length < 2) return null

    return (
        <details className="group mt-6 border-b border-dashed border-line/50 pb-6">
            <summary className="flex items-center justify-between cursor-pointer select-none list-none py-1 text-[11px] font-body uppercase tracking-[0.14em] text-text-muted hover:text-text-main transition-colors [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center gap-2.5">
                    <span
                        className="h-px w-5 bg-line group-open:bg-accent transition-colors duration-200"
                        aria-hidden="true"
                    />
                    Contents
                    <span className="hidden sm:inline font-mono text-[10px] normal-case tracking-wide text-text-dim tabular-nums">
                        — {headings.length} sections
                    </span>
                </span>
                <span className="inline-flex items-center gap-2 shrink-0">
                    <span className="sm:hidden font-mono text-[10px] normal-case tracking-wide text-text-dim tabular-nums">
                        {headings.length}
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-line/60 group-open:border-line text-text-muted group-open:text-text-main group-hover:border-line transition-colors duration-200">
                        <span className="transition-transform duration-200 group-open:rotate-90 text-[11px] leading-none">
                            ▸
                        </span>
                    </span>
                </span>
            </summary>
            <nav
                aria-label="Table of contents"
                className="mt-4 flex flex-col gap-0.5 border-l border-line/30 ml-[10px] pl-0"
            >
                {headings.map((heading) => (
                    <a
                        key={heading.id}
                        href={`#${heading.id}`}
                        className={`block font-body text-[13.5px] leading-snug py-1.5 pl-3 -ml-px border-l-2 transition-colors ${
                            heading.level === 3
                                ? 'ml-4 text-[13px] text-text-muted'
                                : 'text-text-dim'
                        } hover:text-text-main hover:border-line/60 ${
                            activeId === heading.id
                                ? 'border-accent !text-text-main'
                                : 'border-transparent'
                        }`}
                        title={heading.text}
                    >
                        {heading.text}
                    </a>
                ))}
            </nav>
        </details>
    )
}
