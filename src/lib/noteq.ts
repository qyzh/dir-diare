import { getAllDocuments, getDocumentByField, makeCrud } from './db-helpers'
import { unstable_cache } from 'next/cache'

export interface noteQ {
    _id: string
    date: string
    note: string
    author?: string
    source?: string
}

const crud = makeCrud<noteQ>('dirnote', { sort: { field: '_id', order: -1 } })

export const getNoteQ = unstable_cache(
    async (): Promise<noteQ[]> => getAllDocuments<noteQ>('dirnote', '_id', -1),
    ['noteqs-list'],
    { tags: ['noteqs'] }
)

export const getNoteQById = unstable_cache(
    async (id: string): Promise<noteQ | null> =>
        getDocumentByField<noteQ>('dirnote', '_id', id),
    ['noteq-by-id'],
    { tags: ['noteqs'] }
)
export const createNoteQ = crud.create
export const updateNoteQ = (id: string, note: Partial<noteQ>) =>
    crud.updateByField('_id', id, note)
export const deleteNoteQ = (id: string) => crud.deleteByField('_id', id)
