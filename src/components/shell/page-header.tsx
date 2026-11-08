import Image from 'next/image'
import type { ReactNode } from 'react'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'

interface PageHeaderProps {
    title: ReactNode
    /** The page's pixel sprite; it hangs top-right as the paper's lamp. */
    sprite: { src: string; width: number; height: number }
    description?: ReactNode
    /** A handwritten aside, e.g. when the latest item was added. */
    note?: string | null
    /** Buttons or links under the note, e.g. a project's live site. */
    actions?: ReactNode
    /**
     * The listing command shown above the content, e.g. `ls ~/m`. Leave it out
     * to place the line yourself with `ListingLine`.
     */
    command?: string
    /** What the listing holds, shown opposite the command. */
    count?: string | null
    /** `entry` sets a long post title smaller than a page name. */
    size?: 'page' | 'entry'
}

/** The terminal-style line that sits above a page's entries. */
export function ListingLine({
    command,
    count,
    className = 'mt-8',
}: {
    command: string
    count?: string | null
    className?: string
}) {
    return (
        <div
            className={`flex items-baseline justify-between gap-4 border-b border-dashed border-line pb-2 text-[13px] ${className}`}
        >
            <p aria-hidden className="text-text-dim">
                <span className="text-accent">$</span> {command}
            </p>
            {count ? <p className="shrink-0 text-text-dim">{count}</p> : null}
        </div>
    )
}

/**
 * The header of each list page: the home hero's graph paper, held still.
 * The page's sprite is the lamp and the grid lines near it are lit in steps
 * (see `.page-header` in global.css). Ends with the terminal-style listing
 * line that the home page uses above its entries, unless `command` is left
 * out.
 */
export function PageHeader({
    title,
    sprite,
    description,
    note,
    actions,
    command,
    count,
    size = 'page',
}: PageHeaderProps) {
    return (
        <header className="page-header relative isolate mb-2">
            <div
                aria-hidden
                className="page-header-paper pointer-events-none absolute -top-8 bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 select-none"
            />
            <Image
                src={sprite.src}
                alt=""
                aria-hidden
                width={sprite.width}
                height={sprite.height}
                priority
                className="page-header-lamp pointer-events-none absolute object-contain select-none"
            />
            <TStagger delay={80}>
                <TStaggerLine index={1} className="block">
                    <h1
                        className={
                            size === 'entry'
                                ? 'font-serif text-[2.1rem] leading-[1.05] tracking-tight text-text-bright sm:text-5xl'
                                : 'font-serif text-[2.75rem] leading-[0.9] tracking-tight text-text-bright sm:text-6xl'
                        }
                    >
                        {title}
                    </h1>
                </TStaggerLine>
                <TStaggerLine index={2} className="block">
                    {description ? (
                        <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-text-mid sm:text-[15px]">
                            {description}
                        </p>
                    ) : null}
                    {note ? (
                        <p
                            className="mt-3 -rotate-2 text-[1.45rem] leading-[1.05] text-balance text-accent/85 sm:text-[1.6rem]"
                            style={{
                                fontFamily:
                                    'var(--font-reenie-beanie), cursive',
                            }}
                        >
                            {note}
                        </p>
                    ) : null}
                    {actions ? <div className="mt-5">{actions}</div> : null}
                </TStaggerLine>
                {command ? (
                    <TStaggerLine index={3} className="block">
                        <ListingLine command={command} count={count} />
                    </TStaggerLine>
                ) : null}
            </TStagger>
        </header>
    )
}
