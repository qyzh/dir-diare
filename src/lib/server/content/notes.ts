import 'server-only'

import { unstable_cache } from 'next/cache'
import { getDocumentByField, makeCrud } from '../storage/db-helpers'
import {
    contentRecord,
    requiredText,
    textFields,
    contentDate,
} from '../../shared/content-validation'
import type { ContentKind } from '../http/content-kind'

export interface Note {
    _id: string
    date: string
    note: string
    author?: string
    source?: string
}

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

function noteFields(input: unknown): Partial<Note> {
    const body = contentRecord(input)
    const fields = textFields(body, ['note', 'author', 'source'])
    if (fields.note !== undefined) requiredText(fields.note, 'note')
    return {
        ...fields,
        ...(body.date !== undefined
            ? { date: contentDate(body.date, 'date') }
            : {}),
    }
}

export async function createNote(input: unknown): Promise<Note> {
    const fields = noteFields(input)
    return crud.create({
        ...fields,
        note: requiredText(fields.note, 'note'),
        date: fields.date ?? new Date().toISOString(),
    })
}

export const updateNote = async (id: string, input: unknown) =>
    crud.updateByField('_id', id, noteFields(input))

export const deleteNote = (id: string) => crud.deleteByField('_id', id)

export const noteKind: ContentKind<Note> = {
    noun: 'note',
    plural: 'notes',
    param: 'id',
    cacheTag: CACHE_TAG,
    listPath: '/n',
    list: () => getAllNotes(),
    get: (id) => getNoteById(id),
    create: createNote,
    update: updateNote,
    remove: deleteNote,
}
