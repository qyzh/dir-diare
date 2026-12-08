import type { Metadata } from 'next'
import { getAllNotes } from '@/lib/server/content/notes'
import type { Note } from '@/lib/server/content/notes'
import Footer from '@/components/shell/footer'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import ShareStoryButton from '@/components/share/share-story'
import { formatDate } from '@/lib/shared/utils'
import { toNoteDate } from '@/lib/shared/note-date'
import { describeNoteSource } from '@/lib/shared/note-source'
import { buildPageMetadata } from '@/lib/shared/seo'

const QUOTES_DESCRIPTION =
    'Collection of quotes and notes from various sources.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Quotes',
    description: QUOTES_DESCRIPTION,
    path: '/n',
    ogSummary: QUOTES_DESCRIPTION,
})

export const revalidate = 3600

function QuoteSource({ source }: { source?: string }) {
    const described = describeNoteSource(source)
    if (!described) return null
    if (described.kind === 'text') {
        return <span>{described.label}</span>
    }
    return (
        <a
            href={described.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mdx-link mdx-link--ext"
        >
            {described.label}
        </a>
    )
}

/**
 * One saved quote. The pixel mark hangs in the margin, the speaker is
 * handwritten under the words, and the row takes the journal's dither on
 * hover (`.journal-row`, `.quote-row` in global.css).
 */
function QuoteItem({ note }: { note: Note }) {
    const kept = toNoteDate(note.date)
    return (
        <article
            id={note._id}
            className="journal-row quote-row group -mx-3 scroll-mt-24 px-3 pt-6 pb-5 sm:-mx-4 sm:grid sm:grid-cols-[40px_1fr] sm:gap-x-2 sm:px-4 sm:pt-7"
        >
            <span aria-hidden className="journal-row-dither" />
            <span
                aria-hidden
                className="block font-serif text-[34px] leading-[0.8] text-accent-dim transition-colors duration-[var(--duration-fast)] select-none group-hover:text-accent sm:pt-1 sm:text-[44px]"
            >
                “
            </span>
            <figure className="min-w-0">
                <blockquote className="max-w-[58ch] text-prose leading-prose text-pretty text-text-main">
                    <p>{note.note}</p>
                </blockquote>
                {note.author ? (
                    <figcaption className="quote-hand mt-2.5 text-hand leading-none text-accent">
                        {note.author}
                    </figcaption>
                ) : null}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-[18px] gap-y-1 text-[13px] text-text-dim">
                    <QuoteSource source={note.source} />
                    {kept ? (
                        <span className="text-text-muted">
                            kept <time dateTime={kept}>{formatDate(kept)}</time>
                        </span>
                    ) : null}
                    <span className="-ml-1.5 w-full sm:-my-3 sm:ml-auto sm:w-auto">
                        <ShareStoryButton
                            quiet
                            kind="quote"
                            id={note._id}
                            note={note.note}
                            author={note.author}
                            source={note.source}
                            date={kept ?? undefined}
                        />
                    </span>
                </div>
            </figure>
        </article>
    )
}

export default async function Page() {
    const notes = await getAllNotes()
    const latest = toNoteDate(notes[0]?.date)

    return (
        <>
            <main>
                <PageHeader
                    title="Quotes"
                    celestial="constellation"
                    description="Collection of quotes and notes from various sources, slowly collected."
                    note={latest ? `the latest on ${formatDate(latest)}` : null}
                    command="ls ~/n"
                    count={`${notes.length} ${notes.length === 1 ? 'quote' : 'quotes'}`}
                />
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="mt-2">
                            {notes.map((note) => (
                                <QuoteItem key={note._id} note={note} />
                            ))}
                            {notes.length === 0 && (
                                <p className="mt-4 text-sm text-text-muted">
                                    No quotes yet. The first one is still being
                                    written down.
                                </p>
                            )}
                        </div>
                    </TStaggerLine>
                </TStagger>
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
