'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { AUTHORIZED_USER } from '@/lib/constants'
import { inputClassName, labelClassName } from '../../_components/formStyles'
import FormActionBar from '../../_components/ui/FormActionBar'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateNoteQPage() {
    const router = useRouter()
    const { toast } = useToast()
    const [date, setDate] = useState('')
    const [note, setNote] = useState('')
    const [author, setAuthor] = useState(AUTHORIZED_USER)
    const [source, setSource] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch('/api/noteqs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: date || new Date().toISOString(),
                    note,
                    author,
                    source,
                }),
            })
            if (!res.ok) throw new Error('Failed to create note')
            toast('success', 'Note created')
            router.push('/x/noteqs')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AdminShell title="New Note" backHref="/x/noteqs" backLabel="Notes">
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
                                placeholder="Quote or note text..."
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <label className={labelClassName}>Author</label>
                                <input
                                    className={inputClassName}
                                    value={author}
                                    onChange={(e) => setAuthor(e.target.value)}
                                    placeholder="e.g. Camus"
                                />
                            </div>
                            <div>
                                <label className={labelClassName}>Source</label>
                                <input
                                    className={inputClassName}
                                    value={source}
                                    onChange={(e) => setSource(e.target.value)}
                                    placeholder="e.g. The Stranger"
                                />
                            </div>
                        </div>

                        <div>
                            <label className={labelClassName}>
                                Date (Optional)
                            </label>
                            <input
                                className={inputClassName}
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                placeholder="2024-01-15T10:00:00.000Z"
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
                    <UKButton type="submit" disabled={submitting}>
                        {submitting ? 'Creating...' : 'Create Note'}
                    </UKButton>
                </FormActionBar>
            </form>
        </AdminShell>
    )
}
