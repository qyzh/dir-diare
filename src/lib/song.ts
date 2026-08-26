import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'

export interface Song {
    _id: string
    title: string
    singer: string
    lyric?: string
    cover?: string
    date: string
}

const crud = makeCrud<Song>('dirmsong', { sort: { field: 'date', order: -1 } })

export const getAllSongs = unstable_cache(
    async (): Promise<Song[]> => getAllDocuments<Song>('dirmsong', 'date', -1),
    ['songs-list'],
    { tags: ['songs'] }
)

export const getSongById = unstable_cache(
    async (id: string): Promise<Song | null> =>
        getDocumentByField<Song>('dirmsong', '_id', id),
    ['song-by-id'],
    { tags: ['songs'] }
)

export const createSong = crud.create
export const updateSong = (id: string, patch: Partial<Song>) =>
    crud.updateByField('_id', id, patch)
export const deleteSong = (id: string) => crud.deleteByField('_id', id)
