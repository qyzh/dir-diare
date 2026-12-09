import type { ReactNode } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'

interface ProjectLinksProps {
    liveUrl?: string
    repoUrl?: string
}

const BASE =
    'inline-flex items-center gap-2 border px-3.5 py-2 text-[13px] leading-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:bg-bg-card focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg'

function ProjectLink({
    href,
    primary,
    children,
}: {
    href: string
    primary?: boolean
    children: ReactNode
}) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BASE} ${
                primary
                    ? 'border-accent-dim text-accent-bright hover:border-accent'
                    : 'border-line text-text-main hover:border-text-muted'
            }`}
        >
            {children}
            <span className="sr-only"> (opens in a new tab)</span>
            <HugeiconsIcon
                icon={ArrowUpRight01Icon}
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className="size-(--icon-md) shrink-0"
            />
        </a>
    )
}

/** Where a project runs and where its source lives; each shows only if set. */
export function ProjectLinks({ liveUrl, repoUrl }: ProjectLinksProps) {
    if (!liveUrl && !repoUrl) return null

    return (
        <div className="flex flex-wrap gap-2.5">
            {liveUrl ? (
                <ProjectLink href={liveUrl} primary>
                    Open live site
                </ProjectLink>
            ) : null}
            {repoUrl ? (
                <ProjectLink href={repoUrl}>View source</ProjectLink>
            ) : null}
        </div>
    )
}
