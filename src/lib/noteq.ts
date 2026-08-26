import { getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'

export interface Note {
    _id: string
    date: string
    note: string
    author?: string
    source?: string
}

export type Quote = Note

const COLLECTION_NAME = 'dirnote'
const CACHE_TAG = 'noteqs'
const CACHE_KEY_LIST = ['noteqs-list']
const CACHE_KEY_BY_ID = ['noteq-by-id']

const crud = makeCrud<Note>(COLLECTION_NAME, {
    sort: { field: '_id', order: -1 },
})

export const getAllNotes = unstable_cache(
    async (): Promise<Note[]> => crud.getAll(),
    CACHE_KEY_LIST,
    { tags: [CACHE_TAG] }
)

export const getNoteById = unstable_cache(
    async (id: string): Promise<Note | null> =>
        getDocumentByField<Note>(COLLECTION_NAME, '_id', id),
    CACHE_KEY_BY_ID,
    { tags: [CACHE_TAG] }
)

export const createNoteQ = crud.create

export const updateNoteQ = (id: string, note: Partial<Note>) =>
    crud.updateByField('_id', id, note)

export const deleteNoteQ = (id: string) => crud.deleteByField('_id', id)

export const getNoteQ = getAllNotes

export const getNoteQById = getNoteById

export type NoteQ = Note
