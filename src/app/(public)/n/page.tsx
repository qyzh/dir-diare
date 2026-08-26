import { getNoteQ } from '@/lib/noteq'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import type { Note } from '@/lib/noteq'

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
        <span>
            {!isFirst && ' — '}
            {isExternalUrl(value) ? (
                <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-2 hover:text-accent"
                >
                    {value}
                </a>
            ) : (
                value
            )}
        </span>
    )
}

function QuoteAttribution({ note }: { note: Note }) {
    const parts = getAttributionParts(note)
    if (parts.length === 0) return null

    return (
        <p className="text-sm text-neutral-500 mt-2">
            {parts.map((part, index) => (
                <AttributionPart
                    key={`${part}-${index}`}
                    value={part}
                    isFirst={index === 0}
                />
            ))}
        </p>
    )
}

function QuoteItem({ note }: { note: Note }) {
    return (
        <article className="border-b border-dashed border-neutral-700 pb-4 mb-8">
            <p>{note.note}</p>
            <QuoteAttribution note={note} />
        </article>
    )
}

function EmptyState() {
    return <p className="text-text-muted text-sm">No notes yet.</p>
}

function PageHeader() {
    return (
        <div className="mb-8">
            <h1 className="font-serif text-3xl text-text-main mb-1">Quotes</h1>
            <p className="text-sm text-text-muted">
                Collection of quotes and notes from various sources.
            </p>
        </div>
    )
}

export default async function Page() {
    const notes = await getNoteQ()

    return (
        <main>
            <PageHeader />
            <div>
                {notes.length === 0 ? (
                    <EmptyState />
                ) : (
                    notes.map((note) => (
                        <QuoteItem key={note._id} note={note} />
                    ))
                )}
            </div>
            <Footer />
        </main>
    )
}
