import Link from 'next/link'
import { getNoteQ } from '@/lib/noteq'
import type { Metadata } from 'next'
import Footer from '@/components/footer'

export const metadata: Metadata = {
    title: 'Quotes',
    description: 'Collection of quotes and notes from various sources.',
    alternates: { canonical: '/n' },
}

const isUrl = (s: string | undefined): s is string =>
    /^https?:\/\//i.test(s ?? '')

export const revalidate = 3600

export default async function Page() {
    const notes = await getNoteQ()

    return (
        <main>
            <div className="mb-8">
                <h1 className="font-serif text-3xl text-text-main mb-1">
                    Quotes
                </h1>
                <p className="text-sm text-text-muted">
                    Collection of quotes and notes from various sources.
                </p>
            </div>
            <div>
                {notes.map((note, i) => (
                    <div
                        key={note._id}
                        className="border-b border-dashed border-neutral-700 pb-4 mb-8"
                    >
                        <div>
                            <p>{note.note}</p>
                            {(note.author || note.source) && (
                                <p className="text-sm text-neutral-500 mt-2">
                                    {[note.author, note.source]
                                        .filter(Boolean)
                                        .map((part, i) => (
                                            <span key={i}>
                                                {i > 0 && ' — '}
                                                {isUrl(part) ? (
                                                    <a
                                                        href={part}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="hover:underline underline-offset-2 hover:text-accent"
                                                    >
                                                        {part}
                                                    </a>
                                                ) : (
                                                    part
                                                )}
                                            </span>
                                        ))}
                                </p>
                            )}
                        </div>
                    </div>
                ))}
                {notes.length === 0 && (
                    <p className="text-text-muted text-sm">No notes yet.</p>
                )}
            </div>
            <Footer />
        </main>
    )
}
