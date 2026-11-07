import Link from 'next/link'
import React from 'react'

interface TagUserProps {
    children: React.ReactNode
    link?: string
    className?: string
}

export default function TagUser({
    children,
    link,
    className = '',
}: TagUserProps) {
    const chip = (
        <span
            className={`inline-flex items-center pl-0 pr-1.5 text-[0.78rem] leading-none text-accent whitespace-nowrap align-middle
          border border-accent/22 bg-linear-135 from-accent/10 to-accent/4
          hover:border-accent/55 hover:from-accent/16 hover:to-accent/7
          hover:shadow-[0_0_10px_color-mix(in_srgb,var(--color-accent)_15%,transparent)] transition-[border-color,background,box-shadow] duration-[180ms]
          ${link ? 'cursor-pointer' : 'cursor-default'}`}
        >
            {/* @ badge */}
            <span className="inline-flex items-center justify-center w-[18px] h-[18px] bg-accent/15 text-accent text-[0.7rem] font-bold mr-[5px] shrink-0 leading-none">
                @
            </span>
            {children}
        </span>
    )

    if (link) {
        return (
            <Link
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={`${className} no-underline inline-flex`}
            >
                {chip}
            </Link>
        )
    }

    return <span className={`${className} inline-flex`}>{chip}</span>
}
