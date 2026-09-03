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
        // Small delay to ensure MDX has finished rendering and rehype-slug has applied IDs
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
        <details className="group mb-8 border-b border-neutral-800 pb-4">
            <summary className="flex items-center justify-between cursor-pointer select-none text-sm font-serif uppercase tracking-widest text-text-dim hover:text-text-main">
                Contents
                <span className="transition-transform group-open:rotate-90 text-text-muted">
                    ▸
                </span>
            </summary>
            <nav
                aria-label="Table of contents"
                className="mt-3 flex flex-col gap-1"
            >
                {headings.map((heading) => (
                    <a
                        key={heading.id}
                        href={`#${heading.id}`}
                        className={`${heading.level === 3 ? 'pl-4' : ''} text-sm text-text-dim hover:text-text-main py-1 border-l border-line hover:border-accent pl-2 -ml-0.5 transition-colors ${activeId === heading.id ? 'text-accent border-accent' : ''}`}
                        title={heading.text}
                    >
                        {heading.text}
                    </a>
                ))}
            </nav>
        </details>
    )
}
