'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Message01Icon } from '@hugeicons/core-free-icons'
import { Note } from '@/lib/noteq'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import RowQuickActions from '../_components/RowQuickActions'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/formStyles'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import { useSearchFilter } from '../_components/useSearchFilter'

export default function NoteQsPage() {
    const {
        data: noteQs,
        isLoading,
        error,
        refresh,
    } = useAdminData<Note>('/api/noteqs')
    const actions = useContentActions(refresh)
    const { query, setQuery, filtered } = useSearchFilter(
        noteQs,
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
            title="Manage Notes"
            actions={
                <Link href="/x/noteqs/create">
                    <UKButton variant="primary">Create New Note</UKButton>
                </Link>
            }
        >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-dim">
                    {noteQs.length} note{noteQs.length === 1 ? '' : 's'}
                </p>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search notes…"
                    aria-label="Search notes"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                title={`Notes${query.trim() ? ` · ${filtered.length} match` : ''}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'Nothing matches this search.'
                        : 'No notes yet.'
                }
                emptyIcon={Message01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href="/x/noteqs/create">
                            <UKButton variant="secondary">
                                Add your first note
                            </UKButton>
                        </Link>
                    )
                }
            >
                {filtered.length === 0 ? null : (
                    <div className="space-y-1.5">
                        {filtered.map((note) => (
                            <article
                                key={note._id}
                                className="group flex flex-col justify-between gap-3 border border-line bg-bg px-4 py-3 hover:border-text-dim transition-colors duration-150 lg:flex-row lg:items-center"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-[13px] text-text-mid font-serif group-hover:text-text-main transition-colors duration-150 line-clamp-2">
                                        {note.note.slice(0, 140)}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-text-dim font-mono">
                                        {new Date(
                                            note.date
                                        ).toLocaleDateString()}
                                    </p>
                                </div>
                                <RowQuickActions
                                    editHref={`/x/noteqs/edit/${note._id}`}
                                    disabled={actions.rowBusy === note._id}
                                    onDelete={() =>
                                        actions.requestDelete({
                                            id: note._id,
                                            title: note.note.slice(0, 60),
                                            noun: 'note',
                                            run: async () => {
                                                const response = await fetch(
                                                    `/api/noteqs/${note._id}`,
                                                    { method: 'DELETE' }
                                                )
                                                if (!response.ok) {
                                                    throw new Error(
                                                        'Failed to delete note'
                                                    )
                                                }
                                            },
                                        })
                                    }
                                />
                            </article>
                        ))}
                    </div>
                )}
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
