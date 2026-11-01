'use client'

import { songsApi } from '@/lib/admin-api'
import AdminShell from '../../_components/AdminShell'
import SongForm, {
    EMPTY_SONG,
    type SongFormValues,
} from '../../_components/SongForm'
import { fromDateTimeLocal } from '../../_components/dateTimeLocal'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateSongPage() {
    const { toast } = useToast()

    const save = async (v: SongFormValues) => {
        try {
            await songsApi.create({
                title: v.title,
                singer: v.singer,
                lyric: v.lyric,
                cover: v.cover,
                date: fromDateTimeLocal(v.date) ?? new Date().toISOString(),
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t create song'
            )
            throw err
        }
        toast('success', `“${v.title || 'Song'}” created`)
    }

    return (
        <AdminShell title="New song" variant="editor">
            <SongForm
                isNew
                initial={EMPTY_SONG}
                onSave={save}
                redirectAfterSave="/x/songs"
            />
        </AdminShell>
    )
}
