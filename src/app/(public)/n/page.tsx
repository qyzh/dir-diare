import { getAllNotes } from '@/lib/noteq'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import type { Note } from '@/lib/noteq'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import ShareStoryButton from '@/components/share-story'
import { HugeiconsIcon } from '@hugeicons/react'
import { Note01Icon } from '@hugeicons/core-free-icons'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'Quotes',
    description: 'Collection of quotes and notes from various sources.',
    alternates: { canonical: '/n' },
}

export const revalidate = 3600

const isExternalUrl = (value: string | undefined): value is string =>
    /^https?:\/\//i.test(value ?? '')

function getAttributionParts(note: Note): string[] {
    return [note.author, note.source].filter((v): v is string => Boolean(v))
}

function AttributionPart({
    value,
    isFirst,
}: {
    value: string
    isFirst: boolean
}) {
    return (
        <span className="inline">
            {!isFirst && (
                <span className="text-text-muted/60 mx-1.5" aria-hidden>
                    —
                </span>
            )}
            {isExternalUrl(value) ? (
                <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono hover:text-accent hover:underline underline-offset-2 decoration-line transition-colors duration-[var(--duration-fast)] break-all"
                >
                    {value}
                </a>
            ) : (
                <span className={isFirst ? 'font-body' : 'font-mono'}>
                    {value}
                </span>
            )}
        </span>
    )
}

function QuoteAttribution({ note }: { note: Note }) {
    const parts = getAttributionParts(note)
    if (parts.length === 0) return null

    return (
        <cite className="not-italic flex flex-wrap items-center text-xs tracking-wide text-text-muted">
            <span
                className="h-px w-6 bg-line shrink-0 mr-2.5 hidden sm:block"
                aria-hidden
            />
            <span className="flex flex-wrap items-center gap-y-1">
                {parts.map((part, index) => (
                    <AttributionPart
                        key={`${part}-${index}`}
                        value={part}
                        isFirst={index === 0}
                    />
                ))}
            </span>
        </cite>
    )
}

function QuoteItem({ note, index }: { note: Note; index: number }) {
    const num = String(index + 1).padStart(2, '0')

    return (
        <article
            id={note._id}
            className="group scroll-mt-24 border-b border-dashed border-line pb-7 pt-7 last:border-0 last:mb-0 last:pb-0 -mx-2 px-2 hover:bg-bg-card transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]"
        >
            <div className="flex gap-3 sm:gap-4">
                <span className="hidden sm:block font-mono text-xs tracking-widest text-text-muted/50 pt-[6px] select-none tabular-nums shrink-0 w-7 text-right">
                    {num}
                </span>
                <div className="flex-1 min-w-0">
                    <blockquote className="font-body text-[15px] sm:text-[16px] leading-[1.75] text-text-main text-pretty">
                        <span
                            className="text-accent/35 font-serif text-xl leading-none mr-1 select-none"
                            aria-hidden
                        >
                            “
                        </span>
                        <span className="text-text-main group-hover:text-accent transition-colors">
                            {note.note}
                        </span>
                        <span
                            className="text-accent/35 font-serif text-xl leading-none ml-0.5 select-none"
                            aria-hidden
                        >
                            ”
                        </span>
                    </blockquote>
                    <footer className="mt-3">
                        <QuoteAttribution note={note} />
                    </footer>
                    <div className="mt-3 flex items-center gap-2">
                        <ShareStoryButton
                            kind="quote"
                            id={note._id}
                            note={note.note}
                            author={note.author}
                            source={note.source}
                        />
                    </div>
                </div>
            </div>
        </article>
    )
}

function EmptyState() {
    return (
        <div className="border border-dashed border-line bg-bg-card/50 px-6 py-10 text-center">
            <HugeiconsIcon
                icon={Note01Icon}
                size={24}
                className="mx-auto text-text-muted mb-3 opacity-60"
            />
            <p className="font-serif text-text-main text-sm">No notes yet.</p>
            <p className="text-xs font-mono text-text-muted mt-1">
                Quotes will appear here once collected.
            </p>
        </div>
    )
}

function PageHeader({ count }: { count: number }) {
    return (
        <div className="mb-8">
            <TStagger delay={80}>
                <TStaggerLine
                    index={1}
                    className="font-serif text-3xl text-text-main mb-1"
                >
                    <span className="inline-flex items-center gap-3">
                        <span>Quotes</span>
                        <Image
                            src="/images/dirscroll.png"
                            alt=""
                            width={32}
                            height={35}
                            className="h-10 w-10 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                            aria-hidden
                        />
                    </span>
                </TStaggerLine>
                <TStaggerLine
                    index={2}
                    className="text-sm text-text-muted font-normal leading-relaxed block"
                >
                    Collection of quotes and notes from various sources.
                </TStaggerLine>
                {count > 0 && (
                    <TStaggerLine
                        index={3}
                        className="text-xs font-mono tracking-[0.08em] text-text-dim mt-2 block"
                    >
                        {count} {count === 1 ? 'quote' : 'quotes'} · slow
                        collected
                    </TStaggerLine>
                )}
            </TStagger>
        </div>
    )
}

export default async function Page() {
    const notes = await getAllNotes()

    return (
        <main>
            <PageHeader count={notes.length} />
            <TStagger delay={200}>
                <TStaggerLine index={1} className="block">
                    <div>
                        {notes.length === 0 ? (
                            <EmptyState />
                        ) : (
                            <div className="sm:divide-none">
                                {notes.map((note, i) => (
                                    <QuoteItem
                                        key={note._id}
                                        note={note}
                                        index={i}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </TStaggerLine>
            </TStagger>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
