import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { PencilEdit01Icon } from '@hugeicons/core-free-icons'

interface RecentContentItem {
    id: string
    label: string
    editHref: string
}

interface RecentContentListProps {
    title: string
    items: RecentContentItem[]
    manageHref: string
}

export default function RecentContentList({
    title,
    items,
    manageHref,
}: RecentContentListProps) {
    return (
        <section className="w-full min-w-0 border border-line bg-bg-card">
            <div className="flex items-center justify-between border-b border-line px-[18px] py-[14px]">
                <h2 className="font-mono text-[9px] tracking-[0.2em] uppercase text-accent">
                    {title}
                </h2>
                <Link
                    href={manageHref}
                    className="text-[9px] font-mono tracking-[0.12em] uppercase text-text-dim no-underline hover:text-accent transition-colors duration-150"
                >
                    All →
                </Link>
            </div>

            {items.length === 0 ? (
                <p className="px-[18px] py-5 font-mono text-[11px] text-text-dim">
                    No items yet.
                </p>
            ) : (
                <div>
                    {items.map((item, i) => (
                        <div
                            key={item.id}
                            className={`group flex items-center gap-3 px-[18px] py-[10px] ${
                                i < items.length - 1
                                    ? 'border-b border-line'
                                    : ''
                            }`}
                        >
                            <span className="w-4 shrink-0 text-right font-mono text-[9px] tracking-[0.05em] text-text-dim">
                                {String(i + 1).padStart(2, '0')}
                            </span>

                            <p className="truncate flex-1 min-w-0 font-serif text-[13px] text-text-mid group-hover:text-text-main transition-colors duration-150">
                                {item.label}
                            </p>

                            <Link
                                href={item.editHref}
                                aria-label={`Edit ${item.label}`}
                                className="shrink-0 text-text-dim hover:text-accent transition-colors duration-150"
                            >
                                <HugeiconsIcon
                                    icon={PencilEdit01Icon}
                                    size={12}
                                />
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </section>
    )
}
