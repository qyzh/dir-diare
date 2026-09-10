'use client'
import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Copy01Icon, Tick01Icon } from '@hugeicons/core-free-icons'

export default function CopyUrlButton({ url }: { url: string }) {
    const [copied, setCopied] = useState(false)

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error('Failed to copy: ', err)
        }
    }

    return (
        <button
            type="button"
            onClick={copyToClipboard}
            aria-label={
                copied ? 'URL copied to clipboard' : 'Copy URL to clipboard'
            }
            className={[
                'group inline-flex items-center gap-1.5',
                'h-8 px-3',
                'font-body text-[11px] tracking-wide',
                'border border-dashed transition-colors duration-200',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500',
                'cursor-pointer',
                copied
                    ? 'border-neutral-500 text-neutral-200'
                    : 'border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200',
            ].join(' ')}
        >
            {copied ? (
                <HugeiconsIcon
                    icon={Tick01Icon}
                    size={14}
                    className="text-neutral-200 transition-all duration-200"
                />
            ) : (
                <HugeiconsIcon
                    icon={Copy01Icon}
                    size={14}
                    className="transition-all duration-200 text-neutral-400 group-hover:text-neutral-200"
                />
            )}
            <span className="transition-colors duration-200">
                {copied ? 'Copied!' : 'Copy'}
            </span>
        </button>
    )
}
