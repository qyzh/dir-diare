'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { MusicNote01Icon } from '@hugeicons/core-free-icons'
import type { Song } from '@/lib/server/content/songs'
import Button from '@/components/ui/button'
import AdminShell from '../_components/shell/AdminShell'
import ContentListPanel from '../_components/list/ContentListPanel'
import ContentRow from '../_components/list/ContentRow'
import RowQuickActions from '../_components/list/RowQuickActions'
import { formatDate } from '../_components/list/formatDate'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/ui/formStyles'
import { songAdmin } from '../_components/content/kinds/songs'
import { editHref } from '../_components/content/contentEditor'
import { useContentList } from '../_components/content/useContentList'
import { useContentActions } from '../_components/list/useContentActions'
import { useSearchFilter } from '../_components/list/useSearchFilter'

export default function SongsPage() {
    const { data: songs, isLoading, error, refresh } = useContentList(songAdmin)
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
            title="Songs"
            note={isLoading ? null : `${songs.length} on the list`}
            actions={
                <Link href={songAdmin.paths.create}>
                    <Button variant="primary" className="pointer-coarse:h-11">
                        New song
                    </Button>
                </Link>
            }
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title or singer"
                    aria-label="Search songs"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                command="ls ~/s"
                count={`${filtered.length} song${filtered.length === 1 ? '' : 's'}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'No songs match this search.'
                        : 'No songs yet.'
                }
                emptyHint={query.trim() ? 'Try a shorter search.' : undefined}
                emptyIcon={MusicNote01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href={songAdmin.paths.create}>
                            <Button variant="secondary">
                                Add your first song
                            </Button>
                        </Link>
                    )
                }
            >
                <div>
                    {filtered.map((song) => (
                        <ContentRow
                            key={song._id}
                            href={editHref(songAdmin, song)}
                            title={song.title}
                            meta={song.singer}
                            date={formatDate(song.date)}
                            busy={actions.rowBusy === song._id}
                            leading={
                                song.cover ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={song.cover}
                                        alt=""
                                        className="h-10 w-10 shrink-0 border border-line object-cover"
                                    />
                                ) : undefined
                            }
                            actions={
                                <RowQuickActions
                                    disabled={actions.rowBusy === song._id}
                                    onDelete={() =>
                                        actions.requestDelete({
                                            id: song._id,
                                            title: `${song.title} — ${song.singer}`,
                                            noun: 'song',
                                            run: () =>
                                                songAdmin.api.remove(song._id),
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
