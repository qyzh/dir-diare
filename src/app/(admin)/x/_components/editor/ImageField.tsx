'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Upload01Icon } from '@hugeicons/core-free-icons'
import { uploadImageFile } from '@/lib/client/admin-api'
import { inputClassName } from '../ui/formStyles'

interface ImageFieldProps {
    id: string
    value: string
    onChange: (url: string) => void
    placeholder?: string
    /** Shape of the preview thumbnail. */
    shape?: 'square' | 'wide'
}

/** An image address you can paste or upload, with a small preview. */
export default function ImageField({
    id,
    value,
    onChange,
    placeholder = 'https://…',
    shape = 'square',
}: ImageFieldProps) {
    const fileRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const hasPreview = /^(https?:\/\/|\/)/i.test(value)

    const upload = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setError(null)
        try {
            onChange((await uploadImageFile(file)).url)
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Couldn’t upload the image'
            )
        } finally {
            setUploading(false)
            if (fileRef.current) fileRef.current.value = ''
        }
    }

    return (
        <div className="space-y-2">
            <div className="flex gap-2">
                <input
                    id={id}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={inputClassName}
                />
                <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    aria-label="Upload an image"
                    title="Upload an image"
                    className="inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center border border-line bg-bg-card text-text-mid transition-colors duration-150 hover:border-text-muted hover:text-text-bright focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:opacity-40"
                >
                    <HugeiconsIcon icon={Upload01Icon} size={15} />
                </button>
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={upload}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                />
            </div>
            {uploading && (
                <p role="status" className="text-xs text-text-dim">
                    Uploading…
                </p>
            )}
            {error && (
                <p role="alert" className="text-xs text-danger">
                    {error}
                </p>
            )}
            {hasPreview && (
                <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={value}
                        alt="Preview"
                        className={`border border-line bg-bg object-contain ${shape === 'wide' ? 'h-20 w-40' : 'h-20 w-20'}`}
                    />
                    <button
                        type="button"
                        onClick={() => onChange('')}
                        className="min-h-8 pointer-coarse:min-h-11 cursor-pointer text-xs text-text-dim underline underline-offset-4 transition-colors duration-150 hover:text-danger"
                    >
                        Remove
                    </button>
                </div>
            )}
        </div>
    )
}
