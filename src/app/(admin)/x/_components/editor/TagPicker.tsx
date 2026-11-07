'use client'

import { tagsApi } from '@/lib/client/admin-api'
import { useState, useEffect } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { resolveHugeIcon } from '@/lib/shared/icon-registry'
import type { Tag } from '@/lib/server/content/tags'
import { labelClassName } from '../ui/formStyles'

interface TagPickerProps {
    /** Hide the built-in label when a surrounding field already names it. */
    hideLabel?: boolean
    selected: string[]
    onChange: (tags: string[]) => void
}

export default function TagPicker({
    selected,
    onChange,
    hideLabel = false,
}: TagPickerProps) {
    const [tags, setTags] = useState<Tag[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        tagsApi
            .list()
            .then((data) => {
                setTags(data)
                setLoading(false)
            })
            .catch(() => setLoading(false))
    }, [])

    const toggle = (name: string) => {
        onChange(
            selected.includes(name)
                ? selected.filter((t) => t !== name)
                : [...selected, name]
        )
    }

    return (
        <div>
            {!hideLabel && <label className={labelClassName}>Tags</label>}
            {loading ? (
                <p className="text-xs text-text-dim font-mono">
                    Loading tags...
                </p>
            ) : tags.length === 0 ? (
                <p className="text-xs text-text-dim font-mono">
                    No tags yet.{' '}
                    <a
                        href="/x/tags/create"
                        className="text-accent hover:underline"
                    >
                        Create one
                    </a>
                </p>
            ) : (
                <div className="flex flex-wrap gap-2 mt-1">
                    {tags.map((tag) => {
                        const active = selected.includes(tag.name)
                        const Icon = tag.icon ? resolveHugeIcon(tag.icon) : null
                        return (
                            <button
                                key={tag._id}
                                type="button"
                                onClick={() => toggle(tag.name)}
                                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border transition-colors ${
                                    active
                                        ? 'bg-bg-hover text-accent border-accent'
                                        : 'bg-bg text-text-muted border-line hover:text-text-main hover:border-text-dim'
                                }`}
                            >
                                {Icon && (
                                    <HugeiconsIcon icon={Icon} size={12} />
                                )}
                                {tag.name}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
