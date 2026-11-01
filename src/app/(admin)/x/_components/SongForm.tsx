'use client'

import UKButton from '@/components/ui/ukbtn'
import EditorLayout, { DrawerField } from './EditorLayout'
import { inputClassName } from './formStyles'
import ImageField from './ImageField'
import { useEditorForm } from './useEditorForm'

export interface SongFormValues {
    title: string
    singer: string
    lyric: string
    cover: string
    /** datetime-local string. */
    date: string
}

export const EMPTY_SONG: SongFormValues = {
    title: '',
    singer: '',
    lyric: '',
    cover: '',
    date: '',
}

interface SongFormProps {
    isNew?: boolean
    initial: SongFormValues
    onSave: (values: SongFormValues) => Promise<void>
    onDelete?: () => Promise<void>
    redirectAfterSave?: string
}

/** A song: title and lyric in the middle, singer, cover and date beside them. */
export default function SongForm({
    isNew = false,
    initial,
    onSave,
    onDelete,
    redirectAfterSave,
}: SongFormProps) {
    const { values, set, dirty, saving, error, handleSubmit } = useEditorForm(
        initial,
        onSave,
        redirectAfterSave
    )

    return (
        <EditorLayout
            backHref="/x/songs"
            backLabel="Songs"
            isNew={isNew}
            dirty={dirty}
            saving={saving}
            error={error}
            errorTitle={isNew ? 'Couldn’t create song' : 'Couldn’t save song'}
            onSubmit={handleSubmit}
            onDelete={onDelete}
            deleteNoun="song"
            deleteName={values.title}
            actions={
                <UKButton type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Save song'}
                </UKButton>
            }
            drawer={
                <>
                    <DrawerField label="Singer" htmlFor="song-singer">
                        <input
                            id="song-singer"
                            type="text"
                            required
                            value={values.singer}
                            onChange={(e) => set('singer', e.target.value)}
                            placeholder="Who sings it"
                            className={inputClassName}
                        />
                    </DrawerField>
                    <DrawerField label="Cover" htmlFor="song-cover">
                        <ImageField
                            id="song-cover"
                            value={values.cover}
                            onChange={(url) => set('cover', url)}
                        />
                    </DrawerField>
                    <DrawerField
                        label="Date"
                        htmlFor="song-date"
                        hint="Songs are grouped by this date on the site."
                    >
                        <input
                            id="song-date"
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
                <label htmlFor="song-title" className="sr-only">
                    Title
                </label>
                <input
                    id="song-title"
                    type="text"
                    required
                    value={values.title}
                    onChange={(e) => set('title', e.target.value)}
                    placeholder="Song title"
                    className="w-full border-0 border-b border-line bg-transparent px-0 pb-3 pt-1 font-serif text-[2rem] leading-none tracking-tight text-text-bright caret-accent transition-colors duration-200 placeholder:text-text-muted/50 focus:border-accent focus:outline-none md:text-[2.5rem]"
                />
            </div>
            <div>
                <label
                    htmlFor="song-lyric"
                    className="mb-1.5 block text-[13px] text-text-dim"
                >
                    Lyric
                </label>
                <textarea
                    id="song-lyric"
                    value={values.lyric}
                    onChange={(e) => set('lyric', e.target.value)}
                    rows={16}
                    placeholder="Paste the lyric, one line per line"
                    className="w-full border border-line bg-bg-card px-4 py-3 text-[15px] leading-relaxed text-text-main caret-accent placeholder:text-text-muted focus:border-accent focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/40"
                />
            </div>
        </EditorLayout>
    )
}
