import { makeCrud } from './db-helpers'

export interface noteQ {
    _id: string
    date: string
    note: string
    author?: string
    source?: string
}

const crud = makeCrud<noteQ>('dirnote', { sort: { field: '_id', order: -1 } })

export const getNoteQ = crud.getAll
export const getNoteQById = (id: string) => crud.getByField('_id', id)
export const createNoteQ = crud.create
export const updateNoteQ = (id: string, note: Partial<noteQ>) =>
    crud.updateByField('_id', id, note)
export const deleteNoteQ = (id: string) => crud.deleteByField('_id', id)