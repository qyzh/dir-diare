'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { icons } from 'lucide-react'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import type { Tag } from '@/lib/tags'

function TagIcon({ name }: { name?: string }) {
    if (!name) return null
    const Icon = icons[name as keyof typeof icons]
    return Icon ? <Icon size={14} className="text-text-muted" /> : null
}

export default function TagsManagePage() {
    const {
        data: tags,
        isLoading,
        error,
        refresh,
    } = useAdminData<Tag>('/api/tags')
    const [query, setQuery] = useState('')
    const actions = useContentActions(refresh)

    const filtered = useMemo(() => {
        if (!query.trim()) return tags
        const q = query.trim().toLowerCase()
        return tags.filter(
            (t) =>
                t.name.toLowerCase().includes(q) ||
                t.slug.toLowerCase().includes(q) ||
                (t.description ?? '').toLowerCase().includes(q)
        )
    }, [query, tags])

    return (
        <AdminShell
            title="Manage Tags"
            actions={
                <Link href="/x/tags/create">
                    <UKButton variant="primary">New Tag</UKButton>
                </Link>
            }
        >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-dim">
                    {tags.length} tag{tags.length === 1 ? '' : 's'}
                </p>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tags…"
                    aria-label="Search tags"
                    className="w-full bg-bg-card border border-line text-text-main font-mono px-3 py-2 text-sm focus:outline-none focus:border-accent transition-colors duration-150 placeholder:text-text-dim md:w-72"
                />
            </div>

            <ContentListPanel
                title={`Tags${query.trim() ? ` · ${filtered.length} match` : ''}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'Nothing matches this search.'
                        : 'No tags yet.'
                }
                emptyAction={
                    !query.trim() && (
                        <Link href="/x/tags/create">
                            <UKButton variant="secondary">
                                Create your first tag
                            </UKButton>
                        </Link>
                    )
                }
            >
                <div className="space-y-1.5">
                    {filtered.map((tag) => (
                        <div
                            key={tag._id}
                            className="group flex flex-col justify-between gap-3 border border-line bg-bg px-4 py-3 hover:border-text-dim transition-colors duration-150 lg:flex-row lg:items-center"
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-text-dim group-hover:text-text-muted transition-colors duration-150">
                                    <TagIcon name={tag.icon} />
                                </span>
                                <div className="min-w-0">
                                    <span className="text-text-main font-mono text-[13px] group-hover:text-text-bright transition-colors duration-150">
                                        {tag.name}
                                    </span>
                                    <span className="ml-2.5 text-[9px] text-text-dim font-mono tracking-[0.08em]">
                                        /{tag.slug}
                                    </span>
                                    {tag.description && (
                                        <p className="text-[10px] text-text-dim font-mono mt-0.5 truncate">
                                            {tag.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                                <Link
                                    href={`/x/tags/edit/${tag._id}`}
                                    aria-label={`Edit tag ${tag.name}`}
                                    className="flex min-h-[32px] items-center px-2.5 py-1 text-[10px] font-mono tracking-[0.08em] uppercase text-text-dim border border-line hover:text-accent hover:border-text-dim transition-all duration-150"
                                >
                                    Edit
                                </Link>
                                <button
                                    onClick={() =>
                                        actions.requestDelete({
                                            id: tag._id,
                                            title: tag.name,
                                            noun: 'tag',
                                            run: async () => {
                                                const res = await fetch(
                                                    `/api/tags/${tag._id}`,
                                                    { method: 'DELETE' }
                                                )
                                                if (!res.ok) {
                                                    throw new Error(
                                                        'Failed to delete tag'
                                                    )
                                                }
                                            },
                                        })
                                    }
                                    disabled={actions.rowBusy === tag._id}
                                    aria-label={`Delete tag ${tag.name}`}
                                    className="flex min-h-[32px] cursor-pointer items-center px-2.5 py-1 text-[10px] font-mono tracking-[0.08em] uppercase text-danger border border-line hover:border-danger-line hover:bg-danger-bg transition-all duration-150 disabled:opacity-30"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </ContentListPanel>

            <ConfirmDialog
                open={!!actions.pendingDelete}
                loading={actions.deleting}
                title="Delete this tag?"
                description={
                    <>
                        Tag “{actions.pendingDelete?.title}” will be permanently
                        removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void actions.confirmDelete()}
                onCancel={actions.cancelDelete}
            />
        </AdminShell>
    )
}
