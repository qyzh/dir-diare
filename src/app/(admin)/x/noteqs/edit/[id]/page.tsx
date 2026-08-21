'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import FormActionBar from '../../../_components/ui/FormActionBar'
import ConfirmDialog from '../../../_components/ui/ConfirmDialog'
import { useToast } from '../../../_components/ui/Toaster'

export default function EditNoteQPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const { toast } = useToast()

    const [date, setDate] = useState('')
    const [note, setNote] = useState('')
    const [author, setAuthor] = useState('')
    const [source, setSource] = useState('')
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (id) {
            fetch(`/api/noteqs/${id}`)
                .then((r) => {
                    if (!r.ok) throw new Error('Failed to fetch')
                    return r.json()
                })
                .then((d) => {
                    setDate(d.date)
                    setNote(d.note)
                    setAuthor(d.author || '')
                    setSource(d.source || '')
                    setLoading(false)
                })
                .catch((err) => {
                    setError(err.message)
                    setLoading(false)
                })
        }
    }, [id])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch(`/api/noteqs/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date, note, author, source }),
            })
            if (!res.ok) throw new Error('Failed to update note')
            toast('success', 'Note updated')
            router.push('/x/noteqs')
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
            const res = await fetch(`/api/noteqs/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Failed to delete note')
            toast('success', '“Note” deleted')
            router.push('/x/noteqs')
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
        <AdminShell title="Edit Note" backHref="/x/noteqs" backLabel="Notes">
            {loading ? (
                <p className="text-text-muted font-mono">Loading note...</p>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                    <section className="border border-line bg-bg-card p-6">
                        <div className="space-y-6">
                            <div>
                                <label className={labelClassName}>
                                    Note Content
                                </label>
                                <textarea
                                    className={inputClassName}
                                    rows={8}
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div>
                                    <label className={labelClassName}>
                                        Author
                                    </label>
                                    <input
                                        className={inputClassName}
                                        value={author}
                                        onChange={(e) =>
                                            setAuthor(e.target.value)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Source
                                    </label>
                                    <input
                                        className={inputClassName}
                                        value={source}
                                        onChange={(e) =>
                                            setSource(e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClassName}>Date</label>
                                <input
                                    className={inputClassName}
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    required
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
                            onClick={() => router.push('/x/noteqs')}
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
                        title="Delete this note?"
                        description={`“${note.slice(0, 60) || 'Note'}…” will be permanently removed. This cannot be undone.`}
                        onConfirm={handleDelete}
                        onCancel={() => setShowDeleteConfirm(false)}
                    />
                </form>
            )}
        </AdminShell>
    )
}
