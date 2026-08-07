import { makeCrud } from './db-helpers'

export interface Song {
    _id: string
    title: string
    singer: string
    lyric?: string
    cover?: string
    date: string
}

const crud = makeCrud<Song>('dirmsong', { sort: { field: 'date', order: -1 } })

export const getAllSongs = crud.getAll
export const getSongById = (id: string) => crud.getByField('_id', id)
export const createSong = crud.create
export const updateSong = (id: string, patch: Partial<Song>) =>
    crud.updateByField('_id', id, patch)
export const deleteSong = (id: string) => crud.deleteByField('_id', id)
