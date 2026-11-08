import { getAllNotes } from '@/lib/server/content/notes'
import type { Metadata } from 'next'
import Footer from '@/components/shell/footer'
import type { Note } from '@/lib/server/content/notes'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import { formatDate } from '@/lib/shared/utils'
import ShareStoryButton from '@/components/share/share-story'
import { HugeiconsIcon } from '@hugeicons/react'
import { Note01Icon } from '@hugeicons/core-free-icons'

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
                    className="hover:text-accent hover:underline underline-offset-2 decoration-line transition-colors duration-[var(--duration-fast)] break-all"
                >
                    {value}
                </a>
            ) : (
                <span className={isFirst ? 'text-text-mid' : undefined}>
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
                <span className="hidden sm:block text-xs tracking-widest text-text-muted/50 pt-[6px] select-none tabular-nums shrink-0 w-7 text-right">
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
            <p className="text-xs text-text-muted mt-1">
                Quotes will appear here once collected.
            </p>
        </div>
    )
}

export default async function Page() {
    const notes = await getAllNotes()

    return (
        <main>
            <PageHeader
                title="Quotes"
                sprite={{ src: '/images/dirscroll.png', width: 32, height: 35 }}
                description="Collection of quotes and notes from various sources, slowly collected."
                note={
                    notes[0]?.date
                        ? `the latest on ${formatDate(notes[0].date)}`
                        : null
                }
                command="ls ~/n"
                count={
                    notes.length > 0
                        ? `${notes.length} ${notes.length === 1 ? 'quote' : 'quotes'}`
                        : null
                }
            />
            <TStagger delay={200}>
                <TStaggerLine index={1} className="block">
                    <div className="mt-2">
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
