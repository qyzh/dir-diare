import Link from 'next/link'
import React from 'react'

interface UKTagUserProps {
    children: React.ReactNode
    link?: string
    className?: string
}

export default function UKTagUser({
    children,
    link,
    className = '',
}: UKTagUserProps) {
    const chip = (
        <span
            className={`inline-flex items-center pl-0 pr-1.5 text-[0.78rem] leading-none text-accent whitespace-nowrap align-middle
          border border-[rgba(196,170,126,0.22)] bg-[linear-gradient(135deg,rgba(196,170,126,0.10)_0%,rgba(196,170,126,0.04)_100%)]
          hover:border-[rgba(196,170,126,0.55)] hover:bg-[linear-gradient(135deg,rgba(196,170,126,0.16)_0%,rgba(196,170,126,0.07)_100%)]
          hover:shadow-[0_0_10px_rgba(196,170,126,0.15)] transition-[border-color,background,box-shadow] duration-[180ms]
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
