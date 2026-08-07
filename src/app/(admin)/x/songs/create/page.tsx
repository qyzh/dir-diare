'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import AdminShell from '../../_components/AdminShell'
import UKButton from '@/components/ui/ukbtn'
import { inputClassName, labelClassName } from '../../_components/formStyles'

export default function CreateSongPage() {
    const router = useRouter()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [title, setTitle] = useState('')
    const [singer, setSinger] = useState('')
    const [lyric, setLyric] = useState('')
    const [cover, setCover] = useState('')
    const [date, setDate] = useState(new Date().toISOString())
    const [uploading, setUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setError(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await fetch('/api/images', { method: 'POST', body: formData })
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
            const res = await fetch('/api/songs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    singer,
                    lyric,
                    cover,
                    date: date || new Date().toISOString(),
                }),
            })
            if (!res.ok) throw new Error('Failed to create song')
            router.push('/x/songs')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AdminShell title="New Song">
            <form onSubmit={handleSubmit} className="space-y-6">
                <section className="border border-line bg-bg-card p-6">
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <label className={labelClassName}>Title</label>
                                <input
                                    className={inputClassName}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    required
                                    placeholder="Song title"
                                />
                            </div>
                            <div>
                                <label className={labelClassName}>Singer</label>
                                <input
                                    className={inputClassName}
                                    value={singer}
                                    onChange={(e) => setSinger(e.target.value)}
                                    required
                                    placeholder="Artist"
                                />
                            </div>
                        </div>

                        <div>
                            <label className={labelClassName}>Lyric that hit you</label>
                            <textarea
                                className={inputClassName}
                                rows={3}
                                value={lyric}
                                onChange={(e) => setLyric(e.target.value)}
                                placeholder="A line that hit you different..."
                            />
                        </div>

                        <div>
                            <label className={labelClassName}>Cover URL / Upload</label>
                            <div className="flex gap-2">
                                <input
                                    className={inputClassName}
                                    value={cover}
                                    onChange={(e) => setCover(e.target.value)}
                                    placeholder="Paste image URL or upload below"
                                />
                                <UKButton
                                    type="button"
                                    variant="secondary"
                                    disabled={uploading}
                                    onClick={() => fileInputRef.current?.click()}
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

                {error && <p className="text-sm text-[#c97070] font-mono">{error}</p>}

                <div className="flex items-center gap-4">
                    <UKButton type="submit" disabled={submitting}>
                        {submitting ? 'Creating...' : 'Create Song'}
                    </UKButton>
                    <button
                        type="button"
                        onClick={() => router.push('/x/songs')}
                        className="text-sm text-text-muted hover:text-accent transition-colors font-mono"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </AdminShell>
    )
}
