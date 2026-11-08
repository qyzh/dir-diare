import { noteqsApi } from '@/lib/client/admin-api'
import { AUTHORIZED_USER } from '@/lib/shared/constants'
import type { Note } from '@/lib/server/content/notes'
import { fromDateTimeLocal, toDateTimeLocal } from '../../editor/dateTimeLocal'
import { changedDate, type AdminKind } from '../contentEditor'

export interface NoteFormValues {
    note: string
    author: string
    source: string
    /** datetime-local string; blank on a new note means "now". */
    date: string
}

export const EMPTY_NOTE: NoteFormValues = {
    note: '',
    author: AUTHORIZED_USER,
    source: '',
    date: '',
}

export const noteAdmin: AdminKind<Note, NoteFormValues> = {
    noun: 'note',
    label: 'Notes',
    paths: { list: '/x/noteqs', create: '/x/noteqs/create' },
    editPath: (id) => `/x/noteqs/edit/${encodeURIComponent(id)}`,
    api: noteqsApi,
    keyOf: (note) => note._id,
    empty: EMPTY_NOTE,
    toValues: (note) => ({
        note: note.note,
        author: note.author || '',
        source: note.source || '',
        date: toDateTimeLocal(note.date),
    }),
    toCreateBody: (v) => ({
        note: v.note,
        author: v.author,
        source: v.source,
        date: fromDateTimeLocal(v.date) ?? new Date().toISOString(),
    }),
    toUpdateBody: (v, baseline) => ({
        note: v.note,
        author: v.author,
        source: v.source,
        date: changedDate(v.date, baseline.date),
    }),
    createdMessage: () => 'Note created',
    savedMessage: () => 'Note saved',
}
