'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    Search01Icon,
    HashIcon,
    Tag01Icon,
    Layers01Icon,
    Cancel01Icon,
    SparklesIcon,
} from '@hugeicons/core-free-icons'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import { useSearchFilter } from '../_components/useSearchFilter'
import { resolveHugeIcon } from '@/lib/icon-registry'
import type { Tag } from '@/lib/tags'

function TagIcon({ name }: { name?: string }) {
    if (!name) return null
    const Icon = resolveHugeIcon(name)
    return <HugeiconsIcon icon={Icon} size={14} className="text-text-mid" />
}

export default function TagsManagePage() {
    const {
        data: tags,
        isLoading,
        error,
        refresh,
    } = useAdminData<Tag>('/api/tags')
    const actions = useContentActions(refresh)
    const { query, setQuery, filtered } = useSearchFilter(
        tags,
        useCallback(
            (t: Tag, q: string) =>
                t.name.toLowerCase().includes(q) ||
                t.slug.toLowerCase().includes(q) ||
                (t.description ?? '').toLowerCase().includes(q),
            []
        )
    )

    return (
        <AdminShell
            title="Manage Tags"
            actions={
                <Link href="/x/tags/create" aria-label="Create new tag">
                    <UKButton variant="primary" className="min-h-[44px]">
                        New Tag
                    </UKButton>
                </Link>
            }
        >
            <style>{`
                @keyframes reveal-up { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
                @media (prefers-reduced-motion: reduce) { [data-reveal] { animation: none !important; } }
            `}</style>

            {/* Header meta — editorial, stays within dark OLED system */}
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2">
                        <span
                            className="inline-flex h-5 items-center gap-1.5 border border-accent/20 bg-accent/10 px-2 font-mono text-[8px] uppercase tracking-[0.16em] text-accent"
                            aria-hidden="true"
                        >
                            <HugeiconsIcon icon={SparklesIcon} size={10} />
                            Taxonomy
                        </span>
                        <span
                            className="hidden h-px w-6 bg-line md:block"
                            aria-hidden="true"
                        />
                        <span className="font-mono text-[9px] tracking-[0.14em] text-text-mid uppercase">
                            — Tags
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 border border-line bg-bg px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-text-main">
                            <HugeiconsIcon
                                icon={Layers01Icon}
                                size={12}
                                aria-hidden="true"
                            />
                            <span className="tabular-nums">{tags.length}</span>{' '}
                            tag{tags.length === 1 ? '' : 's'} total
                        </span>
                        {query.trim() && (
                            <span
                                className="inline-flex items-center gap-1.5 border border-accent/20 bg-accent/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-accent"
                                aria-live="polite"
                            >
                                <HugeiconsIcon
                                    icon={HashIcon}
                                    size={12}
                                    aria-hidden="true"
                                />
                                {filtered.length} match
                                {filtered.length === 1 ? '' : 'es'}
                            </span>
                        )}
                    </div>
                    <p className="mt-2 max-w-[52ch] font-mono text-[11px] leading-relaxed text-text-mid">
                        Organise writing with a tight taxonomy — shown on{' '}
                        <span className="text-text-main">/w</span> filters and
                        inside posts.
                    </p>
                </div>

                {/* Search — 44px touch target, icon, clear affordance, focus ring */}
                <div className="relative w-full shrink-0 md:w-80">
                    <label htmlFor="tag-search" className="sr-only">
                        Search tags
                    </label>
                    <HugeiconsIcon
                        icon={Search01Icon}
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                        aria-hidden="true"
                    />
                    <input
                        id="tag-search"
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search name, slug, description…"
                        aria-label="Search tags"
                        className="h-11 w-full border border-line bg-bg-card pl-9 pr-9 font-mono text-sm text-text-main placeholder:text-text-muted focus:border-accent focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 transition-colors duration-200"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Clear search"
                            className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-text-muted transition-colors duration-150 hover:text-text-main focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
                        >
                            <HugeiconsIcon
                                icon={Cancel01Icon}
                                size={14}
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </div>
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
                        <Link
                            href="/x/tags/create"
                            aria-label="Create your first tag"
                        >
                            <UKButton
                                variant="secondary"
                                className="min-h-[44px]"
                            >
                                Create your first tag
                            </UKButton>
                        </Link>
                    )
                }
            >
                <div className="grid grid-cols-1 gap-2">
                    {filtered.map((tag, idx) => (
                        <div
                            key={tag._id}
                            data-reveal
                            className="group flex flex-col gap-3 border border-line bg-bg px-4 py-3 transition-colors duration-200 hover:border-text-dim focus-within:border-accent focus-within:ring-1 focus-within:ring-accent/40 active:scale-[0.995] lg:flex-row lg:items-center lg:justify-between"
                            style={{
                                animation:
                                    'reveal-up 280ms cubic-bezier(0.16,1,0.3,1) both',
                                animationDelay: `${Math.min(idx * 30, 240)}ms`,
                            }}
                        >
                            <div className="flex min-w-0 items-start gap-3">
                                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border border-line bg-bg-card text-text-dim transition-colors duration-200 group-hover:border-accent/30 group-hover:text-accent">
                                    <TagIcon name={tag.icon} />
                                    {!tag.icon && (
                                        <HugeiconsIcon
                                            icon={Tag01Icon}
                                            size={14}
                                            className="text-text-mid"
                                            aria-hidden="true"
                                        />
                                    )}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                        <span className="max-w-[20ch] truncate font-mono text-[13px] font-medium tracking-[-0.01em] text-text-main group-hover:text-text-bright transition-colors duration-200">
                                            {tag.name}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-sm border border-line bg-bg-card px-1.5 py-0.5 font-mono text-[9px] tracking-[0.08em] text-text-mid">
                                            <HugeiconsIcon
                                                icon={HashIcon}
                                                size={10}
                                                aria-hidden="true"
                                            />
                                            /{tag.slug}
                                        </span>
                                    </div>
                                    {tag.description ? (
                                        <p className="mt-1 line-clamp-2 font-mono text-[11px] leading-relaxed text-text-mid">
                                            {tag.description}
                                        </p>
                                    ) : (
                                        <p className="mt-1 font-mono text-[10px] italic tracking-[0.04em] text-text-muted">
                                            No description
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 self-stretch lg:self-auto">
                                <Link
                                    href={`/x/tags/edit/${tag._id}`}
                                    aria-label={`Edit tag ${tag.name}`}
                                    className="inline-flex min-h-[44px] min-w-[64px] cursor-pointer items-center justify-center border border-line bg-bg-card px-4 font-mono text-[10px] tracking-[0.08em] uppercase text-text-mid transition-colors duration-200 hover:border-text-dim hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 focus-visible:border-accent active:scale-[0.97]"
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
                                                if (!res.ok)
                                                    throw new Error(
                                                        'Failed to delete tag'
                                                    )
                                            },
                                        })
                                    }
                                    disabled={actions.rowBusy === tag._id}
                                    aria-label={`Delete tag ${tag.name}`}
                                    aria-busy={actions.rowBusy === tag._id}
                                    className="inline-flex min-h-[44px] min-w-[72px] cursor-pointer items-center justify-center border border-line bg-bg-card px-4 font-mono text-[10px] tracking-[0.08em] uppercase text-danger transition-colors duration-200 hover:border-danger-line hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger/60 focus-visible:border-danger-line active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
                                >
                                    {actions.rowBusy === tag._id
                                        ? 'Deleting…'
                                        : 'Delete'}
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
