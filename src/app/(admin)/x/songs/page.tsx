'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { MusicNote01Icon } from '@hugeicons/core-free-icons'
import { Song } from '@/lib/song'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import RowQuickActions from '../_components/RowQuickActions'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/formStyles'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import { useSearchFilter } from '../_components/useSearchFilter'

export default function SongsPage() {
    const {
        data: songs,
        isLoading,
        error,
        refresh,
    } = useAdminData<Song>('/api/songs')
    const actions = useContentActions(refresh)
    const { query, setQuery, filtered } = useSearchFilter(
        songs,
        useCallback(
            (s: Song, q: string) =>
                s.title.toLowerCase().includes(q) ||
                s.singer.toLowerCase().includes(q),
            []
        )
    )

    return (
        <AdminShell
            title="Manage Songs"
            actions={
                <Link href="/x/songs/create">
                    <UKButton variant="primary">Create New Song</UKButton>
                </Link>
            }
        >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-dim">
                    {songs.length} song{songs.length === 1 ? '' : 's'}
                </p>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title or singer…"
                    aria-label="Search songs"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                title={`Songs${query.trim() ? ` · ${filtered.length} match` : ''}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'Nothing matches this search.'
                        : 'No songs yet.'
                }
                emptyIcon={MusicNote01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href="/x/songs/create">
                            <UKButton variant="secondary">
                                Add your first song
                            </UKButton>
                        </Link>
                    )
                }
            >
                <div className="space-y-1.5">
                    {filtered.map((song) => (
                        <article
                            key={song._id}
                            className="group flex items-center gap-4 border border-line bg-bg px-4 py-3 hover:border-text-dim transition-colors duration-150"
                        >
                            {song.cover && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={song.cover}
                                    alt=""
                                    className="h-10 w-10 shrink-0 rounded object-cover"
                                />
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] text-text-mid font-serif group-hover:text-text-main transition-colors duration-150 line-clamp-1">
                                    {song.title} — {song.singer}
                                </p>
                                <p className="mt-0.5 text-[10px] text-text-dim font-mono">
                                    {new Date(song.date).toLocaleDateString()}
                                </p>
                            </div>
                            <RowQuickActions
                                editHref={`/x/songs/edit/${song._id}`}
                                disabled={actions.rowBusy === song._id}
                                onDelete={() =>
                                    actions.requestDelete({
                                        id: song._id,
                                        title: `${song.title} — ${song.singer}`,
                                        noun: 'song',
                                        run: async () => {
                                            const response = await fetch(
                                                `/api/songs/${song._id}`,
                                                { method: 'DELETE' }
                                            )
                                            if (!response.ok) {
                                                throw new Error(
                                                    'Failed to delete song'
                                                )
                                            }
                                        },
                                    })
                                }
                            />
                        </article>
                    ))}
                </div>
            </ContentListPanel>

            <ConfirmDialog
                open={!!actions.pendingDelete}
                loading={actions.deleting}
                title="Delete this song?"
                description={
                    <>
                        “{actions.pendingDelete?.title}” will be permanently
                        removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void actions.confirmDelete()}
                onCancel={actions.cancelDelete}
            />
        </AdminShell>
    )
}
