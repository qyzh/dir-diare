'use client'

import { useState, useEffect, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import FormActionBar from '../../../_components/ui/FormActionBar'
import ConfirmDialog from '../../../_components/ui/ConfirmDialog'
import { useToast } from '../../../_components/ui/Toaster'

export default function EditSongPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [title, setTitle] = useState('')
    const [singer, setSinger] = useState('')
    const [lyric, setLyric] = useState('')
    const [cover, setCover] = useState('')
    const [date, setDate] = useState('')
    const [uploading, setUploading] = useState(false)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (id) {
            fetch(`/api/songs/${id}`)
                .then((r) => {
                    if (!r.ok) throw new Error('Failed to fetch')
                    return r.json()
                })
                .then((d) => {
                    setTitle(d.title)
                    setSinger(d.singer)
                    setLyric(d.lyric || '')
                    setCover(d.cover || '')
                    setDate(d.date)
                    setLoading(false)
                })
                .catch((err) => {
                    setError(err.message)
                    setLoading(false)
                })
        }
    }, [id])

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await fetch('/api/images', {
                method: 'POST',
                body: formData,
            })
            if (!res.ok) throw new Error('Image upload failed')
            const data = await res.json()
            setCover(data.url)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error')
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch(`/api/songs/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, singer, lyric, cover, date }),
            })
            if (!res.ok) throw new Error('Failed to update song')
            toast('success', `“${title || 'Song'}” updated`)
            router.push('/x/songs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async () => {
        setIsDeleting(true)
        try {
            const res = await fetch(`/api/songs/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Failed to delete song')
            toast('success', `“${title || 'Song'}” deleted`)
            router.push('/x/songs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setIsDeleting(false)
            setShowDeleteConfirm(false)
        }
    }

    return (
        <AdminShell title="Edit Song" backHref="/x/songs" backLabel="Songs">
            {loading ? (
                <p className="text-text-muted font-mono">Loading song...</p>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                    <section className="border border-line bg-bg-card p-6">
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div>
                                    <label className={labelClassName}>
                                        Title
                                    </label>
                                    <input
                                        className={inputClassName}
                                        value={title}
                                        onChange={(e) =>
                                            setTitle(e.target.value)
                                        }
                                        required
                                        placeholder="Song title"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Singer
                                    </label>
                                    <input
                                        className={inputClassName}
                                        value={singer}
                                        onChange={(e) =>
                                            setSinger(e.target.value)
                                        }
                                        required
                                        placeholder="Artist"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClassName}>
                                    Lyric that hit you
                                </label>
                                <textarea
                                    className={inputClassName}
                                    rows={3}
                                    value={lyric}
                                    onChange={(e) => setLyric(e.target.value)}
                                    placeholder="A line that hit you different..."
                                />
                            </div>

                            <div>
                                <label className={labelClassName}>
                                    Cover URL / Upload
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        className={inputClassName}
                                        value={cover}
                                        onChange={(e) =>
                                            setCover(e.target.value)
                                        }
                                        placeholder="Paste image URL or upload below"
                                    />
                                    <UKButton
                                        type="button"
                                        variant="secondary"
                                        disabled={uploading}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    >
                                        {uploading ? 'Uploading...' : 'Upload'}
                                    </UKButton>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleUpload}
                                />
                                {cover && /^https?:\/\//i.test(cover) && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={cover}
                                        alt="cover preview"
                                        className="mt-3 h-16 w-16 rounded object-cover"
                                    />
                                )}
                            </div>

                            <div>
                                <label className={labelClassName}>Date</label>
                                <input
                                    className={inputClassName}
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    placeholder="2026-08-08T10:00:00.000Z"
                                />
                            </div>
                        </div>
                    </section>

                    {error && (
                        <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                            {error}
                        </p>
                    )}

                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/songs')}
                            className="font-mono text-sm text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={submitting || isDeleting}
                            className="font-mono text-sm text-danger hover:text-danger transition-colors disabled:opacity-60"
                        >
                            Delete
                        </button>
                        <UKButton
                            type="submit"
                            disabled={submitting || isDeleting}
                        >
                            {submitting ? 'Saving...' : 'Save Changes'}
                        </UKButton>
                    </FormActionBar>
                    <ConfirmDialog
                        open={showDeleteConfirm}
                        loading={isDeleting}
                        title="Delete this song?"
                        description={`“${title || 'Song'} — ${singer || ''}” will be permanently removed. This cannot be undone.`}
                        onConfirm={handleDelete}
                        onCancel={() => setShowDeleteConfirm(false)}
                    />
                </form>
            )}
        </AdminShell>
    )
}
