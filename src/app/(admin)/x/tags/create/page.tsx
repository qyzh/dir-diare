'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../_components/formStyles'
import IconPicker from '../../_components/IconPicker'
import FormActionBar from '../../_components/ui/FormActionBar'
import { useToast } from '../../_components/ui/Toaster'

export default function CreateTagPage() {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [icon, setIcon] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const { toast } = useToast()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/tags', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description, icon }),
            })
            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || 'Failed to create tag')
            }
            toast('success', `“${name || 'Tag'}” created`)
            router.push('/x/tags')
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            setError(message)
            toast('danger', message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AdminShell title="Create Tag" backHref="/x/tags" backLabel="Tags">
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
                            placeholder="e.g. web development"
                            autoFocus
                        />
                        {name && (
                            <p className="mt-1.5 text-[11px] text-text-dim font-mono">
                                slug:{' '}
                                {name
                                    .toLowerCase()
                                    .replace(/\s+/g, '-')
                                    .replace(/[^a-z0-9-]/g, '')}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className={labelClassName}>Description</label>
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

                {error && (
                    <p className="text-sm text-danger font-mono border border-danger-line bg-danger-bg px-3 py-2">
                        {error}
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
                    <UKButton type="submit" disabled={isLoading}>
                        {isLoading ? 'Creating...' : 'Create Tag'}
                    </UKButton>
                </FormActionBar>
            </form>
        </AdminShell>
    )
}
