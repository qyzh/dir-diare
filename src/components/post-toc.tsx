'use client'

import { useEffect, useState } from 'react'
import { Menu, Cancel } from 'pixelarticons/react'

interface Heading {
    id: string
    text: string
    level: number
}

export default function PostTOC() {
    const [headings, setHeadings] = useState<Heading[]>([])
    const [activeId, setActiveId] = useState<string>('')
    const [isOpen, setIsOpen] = useState(false)

    useEffect(() => {
        // Small delay to ensure MDX has finished rendering and rehype-slug has applied IDs
        const timeoutId = setTimeout(() => {
            const elements = Array.from(document.querySelectorAll('.journal-article-body h2, .journal-article-body h3'))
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

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = 'auto'
        }
        return () => {
            document.body.style.overflow = 'auto'
        }
    }, [isOpen])

    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault()
        setIsOpen(false)
        const el = document.getElementById(id)
        if (el) {
            const offset = 80
            const bodyRect = document.body.getBoundingClientRect().top
            const elementRect = el.getBoundingClientRect().top
            const elementPosition = elementRect - bodyRect
            const offsetPosition = elementPosition - offset

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth',
            })
            window.history.pushState(null, '', `#${id}`)
        }
    }

    if (headings.length < 2) return null

    return (
        <div className="mb-8">
            <button
                className="lg:hidden flex items-center text-text-dim hover:text-text-main mb-2"
                onClick={() => setIsOpen(true)}
                aria-label="Open Table of Contents"
            >
                <Menu />
            </button>

            <div className={isOpen ? 'fixed inset-0 z-50 bg-bg p-8 pt-16 flex flex-col gap-1 overflow-y-auto' : 'hidden lg:flex lg:flex-wrap lg:gap-x-4 lg:gap-y-1'}>
                <div className="text-xs uppercase tracking-widest text-text-dim font-bold mb-2 lg:hidden">Contents</div>
                {headings.map((heading) => (
                    <a
                        key={heading.id}
                        href={`#${heading.id}`}
                        onClick={(e) => handleClick(e, heading.id)}
                        className={`${heading.level === 3 ? 'pl-4' : ''} text-sm text-text-dim hover:text-text-main py-1 lg:py-0 ${activeId === heading.id ? 'text-accent' : ''}`}
                        title={heading.text}
                    >
                        {heading.text}
                    </a>
                ))}
            </div>

            {isOpen && (
                <button
                    className="absolute top-4 right-4 flex items-center text-text-dim hover:text-text-main"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close Table of Contents"
                >
                    <Cancel width={16} height={16} className="mr-[0.6rem]" />
                    Close
                </button>
            )}
        </div>
    )
}
