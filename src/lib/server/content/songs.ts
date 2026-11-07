import 'server-only'

import { unstable_cache } from 'next/cache'
import {
    getAllDocuments,
    getDocumentByField,
    makeCrud,
} from '../storage/db-helpers'
import {
    contentRecord,
    requiredText,
    textFields,
    contentDate,
} from '../../shared/content-validation'
import type { ContentKind } from '../http/content-kind'

export interface Song {
    _id: string
    title: string
    singer: string
    lyric?: string
    cover?: string
    date: string
}

const CACHE_TAG = 'songs'

const crud = makeCrud<Song>('dirmsong', { sort: { field: 'date', order: -1 } })

export const getAllSongs = unstable_cache(
    async (): Promise<Song[]> => getAllDocuments<Song>('dirmsong', 'date', -1),
    ['songs-list'],
    { tags: [CACHE_TAG] }
)

export const getSongById = unstable_cache(
    async (id: string): Promise<Song | null> =>
        getDocumentByField<Song>('dirmsong', '_id', id),
    ['song-by-id'],
    { tags: [CACHE_TAG] }
)

function songFields(input: unknown): Partial<Song> {
    const body = contentRecord(input)
    const fields = textFields(body, ['title', 'singer', 'lyric', 'cover'])
    if (fields.title !== undefined) requiredText(fields.title, 'title')
    if (fields.singer !== undefined) requiredText(fields.singer, 'singer')
    return {
        ...fields,
        ...(body.date !== undefined
            ? { date: contentDate(body.date, 'date') }
            : {}),
    }
}

export async function createSong(input: unknown): Promise<Song> {
    const fields = songFields(input)
    return crud.create({
        ...fields,
        title: requiredText(fields.title, 'title'),
        singer: requiredText(fields.singer, 'singer'),
        date: fields.date ?? new Date().toISOString(),
    })
}

export const updateSong = async (id: string, input: unknown) =>
    crud.updateByField('_id', id, songFields(input))
export const deleteSong = (id: string) => crud.deleteByField('_id', id)

export const songKind: ContentKind<Song> = {
    noun: 'song',
    plural: 'songs',
    param: 'id',
    cacheTag: CACHE_TAG,
    listPath: '/m',
    list: () => getAllSongs(),
    get: (id) => getSongById(id),
    create: createSong,
    update: updateSong,
    remove: deleteSong,
}
