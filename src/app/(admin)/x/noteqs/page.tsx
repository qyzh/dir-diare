'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { Message01Icon } from '@hugeicons/core-free-icons'
import type { Note } from '@/lib/server/content/notes'
import Button from '@/components/ui/button'
import AdminShell from '../_components/shell/AdminShell'
import ContentListPanel from '../_components/list/ContentListPanel'
import ContentRow from '../_components/list/ContentRow'
import RowQuickActions from '../_components/list/RowQuickActions'
import { formatDate } from '../_components/list/formatDate'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/ui/formStyles'
import { noteAdmin } from '../_components/content/kinds/notes'
import { editHref } from '../_components/content/contentEditor'
import { useContentList } from '../_components/content/useContentList'
import { useContentActions } from '../_components/list/useContentActions'
import { useSearchFilter } from '../_components/list/useSearchFilter'

export default function NotesPage() {
    const { data: notes, isLoading, error, refresh } = useContentList(noteAdmin)
    const actions = useContentActions(refresh)
    const { query, setQuery, filtered } = useSearchFilter(
        notes,
        useCallback(
            (n: Note, q: string) =>
                n.note.toLowerCase().includes(q) ||
                (n.author ?? '').toLowerCase().includes(q) ||
                (n.source ?? '').toLowerCase().includes(q),
            []
        )
    )

    return (
        <AdminShell
            title="Notes"
            note={isLoading ? null : `${notes.length} saved`}
            actions={
                <Link href={noteAdmin.paths.create}>
                    <Button variant="primary" className="pointer-coarse:h-11">
                        New note
                    </Button>
                </Link>
            }
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search note, author or source"
                    aria-label="Search notes"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                command="ls ~/n"
                count={`${filtered.length} note${filtered.length === 1 ? '' : 's'}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'No notes match this search.'
                        : 'No notes yet.'
                }
                emptyHint={
                    query.trim()
                        ? 'Try a shorter search.'
                        : 'A note is a quote or a thought you want to keep.'
                }
                emptyIcon={Message01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href={noteAdmin.paths.create}>
                            <Button variant="secondary">
                                Add your first note
                            </Button>
                        </Link>
                    )
                }
            >
                <div>
                    {filtered.map((note) => (
                        <ContentRow
                            key={note._id}
                            href={editHref(noteAdmin, note)}
                            title={note.note.slice(0, 140)}
                            meta={[note.author, note.source]
                                .filter(Boolean)
                                .join(', ')}
                            date={formatDate(note.date)}
                            busy={actions.rowBusy === note._id}
                            actions={
                                <RowQuickActions
                                    disabled={actions.rowBusy === note._id}
                                    onDelete={() =>
                                        actions.requestDelete({
                                            id: note._id,
                                            title: note.note.slice(0, 60),
                                            noun: 'note',
                                            run: () =>
                                                noteAdmin.api.remove(note._id),
                                        })
                                    }
                                />
                            }
                        />
                    ))}
                </div>
            </ContentListPanel>

            <ConfirmDialog
                open={!!actions.pendingDelete}
                loading={actions.deleting}
                title="Delete this note?"
                description={
                    <>
                        “{actions.pendingDelete?.title}…” will be permanently
                        removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void actions.confirmDelete()}
                onCancel={actions.cancelDelete}
            />
        </AdminShell>
    )
}
