import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'

export interface Note {
    _id: string
    date: string
    note: string
    author?: string
    source?: string
}

const crud = makeCrud<Note>('dirnote', { sort: { field: '_id', order: -1 } })

export const getNoteQ = unstable_cache(
    async (): Promise<Note[]> => getAllDocuments<Note>('dirnote', '_id', -1),
    ['noteqs-list'],
    { tags: ['noteqs'] }
)

export const getNoteQById = unstable_cache(
    async (id: string): Promise<Note | null> =>
        getDocumentByField<Note>('dirnote', '_id', id),
    ['noteq-by-id'],
    { tags: ['noteqs'] }
)
export const createNoteQ = crud.create
export const updateNoteQ = (id: string, note: Partial<Note>) =>
    crud.updateByField('_id', id, note)
export const deleteNoteQ = (id: string) => crud.deleteByField('_id', id)
