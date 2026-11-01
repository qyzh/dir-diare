'use client'

import { AUTHORIZED_USER } from '@/lib/constants'
import UKButton from '@/components/ui/ukbtn'
import EditorLayout, { DrawerField } from './EditorLayout'
import { inputClassName } from './formStyles'
import { useEditorForm } from './useEditorForm'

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

const isUrl = (value: string) => /^https?:\/\//i.test(value)

interface NoteFormProps {
    isNew?: boolean
    initial: NoteFormValues
    onSave: (values: NoteFormValues) => Promise<void>
    onDelete?: () => Promise<void>
    redirectAfterSave?: string
}

/** A note is a quote or thought: the text in the middle, who and when beside it. */
export default function NoteForm({
    isNew = false,
    initial,
    onSave,
    onDelete,
    redirectAfterSave,
}: NoteFormProps) {
    const { values, set, dirty, saving, error, handleSubmit } = useEditorForm(
        initial,
        onSave,
        redirectAfterSave
    )
    const attribution = [values.author.trim(), values.source.trim()].filter(
        Boolean
    )

    return (
        <EditorLayout
            backHref="/x/noteqs"
            backLabel="Notes"
            isNew={isNew}
            dirty={dirty}
            saving={saving}
            error={error}
            errorTitle={isNew ? 'Couldn’t create note' : 'Couldn’t save note'}
            onSubmit={handleSubmit}
            onDelete={onDelete}
            deleteNoun="note"
            deleteName={values.note.slice(0, 60)}
            actions={
                <UKButton type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Save note'}
                </UKButton>
            }
            drawer={
                <>
                    <DrawerField label="Author" htmlFor="note-author">
                        <input
                            id="note-author"
                            type="text"
                            value={values.author}
                            onChange={(e) => set('author', e.target.value)}
                            placeholder="Camus"
                            className={inputClassName}
                        />
                    </DrawerField>
                    <DrawerField
                        label="Source"
                        htmlFor="note-source"
                        hint={
                            isUrl(values.source)
                                ? 'Shown as a link on the site.'
                                : 'A book, a person or a link.'
                        }
                    >
                        <input
                            id="note-source"
                            type="text"
                            value={values.source}
                            onChange={(e) => set('source', e.target.value)}
                            placeholder="The Stranger or https://…"
                            className={inputClassName}
                        />
                    </DrawerField>
                    <DrawerField
                        label="Date"
                        htmlFor="note-date"
                        hint={
                            isNew
                                ? 'Leave blank to use the time you save.'
                                : undefined
                        }
                    >
                        <input
                            id="note-date"
                            type="datetime-local"
                            value={values.date}
                            onChange={(e) => set('date', e.target.value)}
                            className={inputClassName}
                        />
                    </DrawerField>
                </>
            }
        >
            <div>
                <label htmlFor="note-content" className="sr-only">
                    Note
                </label>
                <textarea
                    id="note-content"
                    value={values.note}
                    onChange={(e) => set('note', e.target.value)}
                    required
                    rows={9}
                    placeholder="The quote or thought, as you want it to read"
                    className="w-full border border-line bg-bg-card px-5 py-4 font-serif text-2xl leading-snug text-text-bright caret-accent placeholder:text-text-muted/60 focus:border-accent focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/40"
                />
                <p className="mt-3 text-sm text-text-dim">
                    {attribution.length > 0
                        ? `— ${attribution.join(', ')}`
                        : 'No author or source yet.'}
                </p>
            </div>
        </EditorLayout>
    )
}
