'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../../_components/formStyles'
import IconPicker from '../../../_components/IconPicker'
import FormActionBar from '../../../_components/ui/FormActionBar'
import { useToast } from '../../../_components/ui/Toaster'
import type { Tag } from '@/lib/tags'

export default function EditTagPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const [name, setName] = useState('')
    const [slug, setSlug] = useState('')
    const [description, setDescription] = useState('')
    const [icon, setIcon] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const router = useRouter()
    const { toast } = useToast()

    useEffect(() => {
        fetch('/api/tags')
            .then((r) => r.json())
            .then((tags: Tag[]) => {
                const tag = tags.find((t) => t._id === id)
                if (tag) {
                    setName(tag.name)
                    setSlug(tag.slug)
                    setDescription(tag.description ?? '')
                    setIcon(tag.icon ?? '')
                } else {
                    setError('Tag not found')
                }
                setIsLoading(false)
            })
            .catch(() => {
                setError('Failed to load tag')
                setIsLoading(false)
            })
    }, [id])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)
        setSubmitError(null)
        try {
            const res = await fetch(`/api/tags/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description, icon }),
            })
            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || 'Failed to update tag')
            }
            toast('success', `“${name || 'Tag'}” updated`)
            router.push('/x/tags')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setSubmitError(message)
            toast('danger', message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const previewSlug = name
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')

    return (
        <AdminShell title="Edit Tag" backHref="/x/tags" backLabel="Tags">
            {isLoading ? (
                <p className="text-text-muted font-mono">Loading...</p>
            ) : error ? (
                <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                    {error}
                </p>
            ) : (
                <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
                    <section className="border border-line bg-bg-card p-6 space-y-4">
                        <div>
                            <label className={labelClassName}>Tag Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={inputClassName}
                                required
                                autoFocus
                            />
                            <p className="mt-1.5 text-[11px] text-text-dim font-mono">
                                slug: {previewSlug}
                                {previewSlug !== slug && (
                                    <span className="ml-2 text-[#c4aa7e]">
                                        (was: {slug})
                                    </span>
                                )}
                            </p>
                        </div>

                        <div>
                            <label className={labelClassName}>
                                Description
                            </label>
                            <textarea
                                rows={3}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className={inputClassName}
                                placeholder="Short description of this tag..."
                            />
                        </div>

                        <IconPicker selected={icon} onChange={setIcon} />
                    </section>

                    {submitError && (
                        <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                            {submitError}
                        </p>
                    )}

                    <FormActionBar>
                        <button
                            type="button"
                            onClick={() => router.push('/x/tags')}
                            className="font-mono text-sm text-text-muted transition-colors hover:text-accent"
                        >
                            Cancel
                        </button>
                        <UKButton type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Updating...' : 'Update Tag'}
                        </UKButton>
                    </FormActionBar>
                </form>
            )}
        </AdminShell>
    )
}
