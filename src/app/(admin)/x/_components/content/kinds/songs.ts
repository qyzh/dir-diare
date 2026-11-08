import { songsApi } from '@/lib/client/admin-api'
import type { Song } from '@/lib/server/content/songs'
import { fromDateTimeLocal, toDateTimeLocal } from '../../editor/dateTimeLocal'
import { changedDate, type AdminKind } from '../contentEditor'

export interface SongFormValues {
    title: string
    singer: string
    lyric: string
    cover: string
    /** datetime-local string. */
    date: string
}

export const EMPTY_SONG: SongFormValues = {
    title: '',
    singer: '',
    lyric: '',
    cover: '',
    date: '',
}

const titleOf = (v: { title: string }) => v.title || 'Song'

export const songAdmin: AdminKind<Song, SongFormValues> = {
    noun: 'song',
    label: 'Songs',
    paths: { list: '/x/songs', create: '/x/songs/create' },
    editPath: (id) => `/x/songs/edit/${encodeURIComponent(id)}`,
    api: songsApi,
    keyOf: (song) => song._id,
    empty: EMPTY_SONG,
    toValues: (song) => ({
        title: song.title,
        singer: song.singer,
        lyric: song.lyric || '',
        cover: song.cover || '',
        date: toDateTimeLocal(song.date),
    }),
    toCreateBody: (v) => ({
        title: v.title,
        singer: v.singer,
        lyric: v.lyric,
        cover: v.cover,
        date: fromDateTimeLocal(v.date) ?? new Date().toISOString(),
    }),
    toUpdateBody: (v, baseline) => ({
        title: v.title,
        singer: v.singer,
        lyric: v.lyric,
        cover: v.cover,
        date: changedDate(v.date, baseline.date),
    }),
    createdMessage: (v) => `“${titleOf(v)}” created`,
    savedMessage: (v) => `“${titleOf(v)}” saved`,
}
