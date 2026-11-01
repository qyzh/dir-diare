'use client'

import { songsApi } from '@/lib/admin-api'
import { use, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import SongForm, { type SongFormValues } from '../../../_components/SongForm'
import {
    fromDateTimeLocal,
    toDateTimeLocal,
} from '../../../_components/dateTimeLocal'
import { useToast } from '../../../_components/ui/Toaster'
import EditorLoading from '../../../_components/ui/EditorLoading'

export default function EditSongPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const [initial, setInitial] = useState<SongFormValues | null>(null)
    const [error, setError] = useState<string | null>(null)
    const loaded = useRef({ iso: '', local: '' })

    useEffect(() => {
        let live = true
        songsApi
            .get(id)
            .then((d) => {
                if (!live) return
                const local = toDateTimeLocal(d.date)
                loaded.current = { iso: d.date, local }
                setInitial({
                    title: d.title,
                    singer: d.singer,
                    lyric: d.lyric || '',
                    cover: d.cover || '',
                    date: local,
                })
            })
            .catch((err: Error) => live && setError(err.message))
        return () => {
            live = false
        }
    }, [id])

    const save = async (v: SongFormValues) => {
        try {
            await songsApi.update(id, {
                title: v.title,
                singer: v.singer,
                lyric: v.lyric,
                cover: v.cover,
                date:
                    v.date === loaded.current.local
                        ? loaded.current.iso
                        : (fromDateTimeLocal(v.date) ?? loaded.current.iso),
            })
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t save song'
            )
            throw err
        }
        toast('success', `“${v.title || 'Song'}” saved`)
    }

    const remove = async () => {
        try {
            await songsApi.remove(id)
        } catch (err) {
            toast(
                'danger',
                err instanceof Error ? err.message : 'Couldn’t delete song'
            )
            throw err
        }
        toast('success', 'Song deleted')
        router.push('/x/songs')
    }

    if (error || !initial) {
        return (
            <AdminShell title="Edit song" variant="editor">
                <EditorLoading
                    backHref="/x/songs"
                    backLabel="Songs"
                    noun="song"
                    error={error}
                />
            </AdminShell>
        )
    }

    return (
        <AdminShell title="Edit song" variant="editor">
            <SongForm initial={initial} onSave={save} onDelete={remove} />
        </AdminShell>
    )
}
