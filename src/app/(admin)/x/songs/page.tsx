'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Song } from '@/lib/song'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import RowQuickActions from '../_components/RowQuickActions'
import { useAdminData } from '../_components/useAdminData'

export default function SongsPage() {
    const { data: songs, isLoading, error, refresh } =
        useAdminData<Song>('/api/songs')
    const [rowBusy, setRowBusy] = useState<string | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)

    const deleteSong = async (song: Song) => {
        if (!window.confirm('Delete this song?')) return

        setActionError(null)
        setRowBusy(song._id)
        try {
            const response = await fetch(`/api/songs/${song._id}`, {
                method: 'DELETE',
            })

            if (!response.ok) {
                throw new Error('Failed to delete song')
            }

            await refresh()
        } catch (err) {
            setActionError(
                err instanceof Error ? err.message : 'An unknown error occurred'
            )
        } finally {
            setRowBusy(null)
        }
    }

    return (
        <AdminShell
            title="Manage Songs"
            actions={
                <Link href="/x/songs/create">
                    <UKButton variant="primary">Create New Song</UKButton>
                </Link>
            }
        >
            {actionError && (
                <p className="mb-4 text-[11px] text-[#9e4a3a] font-mono border border-[#3a1a14] bg-[#1a0e0c] px-3 py-2">
                    {actionError}
                </p>
            )}
            <ContentListPanel
                title="Songs"
                isLoading={isLoading}
                error={error}
                isEmpty={songs.length === 0}
                emptyText="No songs yet."
            >
                <div className="space-y-1.5">
                    {songs.map((song) => (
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
                                disabled={rowBusy === song._id}
                                onDelete={async () => deleteSong(song)}
                            />
                        </article>
                    ))}
                </div>
            </ContentListPanel>
        </AdminShell>
    )
}
