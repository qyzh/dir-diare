'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { ArtPost } from '@/lib/artpost'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import RowQuickActions from '../_components/RowQuickActions'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/formStyles'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import { useSearchFilter } from '../_components/useSearchFilter'

export default function ArtPostsPage() {
    const {
        data: artPosts,
        isLoading,
        error,
        refresh,
    } = useAdminData<ArtPost>('/api/artposts')
    const actions = useContentActions(refresh)
    const {
        query,
        setQuery,
        filtered,
    } = useSearchFilter(
        artPosts,
        useCallback(
            (p: ArtPost, q: string) =>
                p.title.toLowerCase().includes(q) ||
                (p.summary ?? '').toLowerCase().includes(q),
            []
        )
    )

    return (
        <AdminShell
            title="Manage Art"
            actions={
                <Link href="/x/artposts/create">
                    <UKButton variant="primary">Create New Art Post</UKButton>
                </Link>
            }
        >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-dim">
                    {artPosts.length} art post{artPosts.length === 1 ? '' : 's'}
                </p>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search art posts…"
                    aria-label="Search art posts"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                title={`Art posts${query.trim() ? ` · ${filtered.length} match` : ''}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'Nothing matches this search.'
                        : 'No art posts yet.'
                }
                emptyAction={
                    !query.trim() && (
                        <Link href="/x/artposts/create">
                            <UKButton variant="secondary">
                                Create your first art post
                            </UKButton>
                        </Link>
                    )
                }
            >
                <div className="space-y-1.5">
                    {filtered.map((post) => (
                        <article
                            key={post._id}
                            className="group flex flex-col justify-between gap-3 border border-line bg-bg px-4 py-3 hover:border-text-dim transition-colors duration-150 lg:flex-row lg:items-center"
                        >
                            <div className="min-w-0 flex-1">
                                <h3 className="truncate text-[14px] text-text-main font-serif group-hover:text-text-bright transition-colors duration-150">
                                    {post.title}
                                </h3>
                                <p className="mt-0.5 text-[10px] text-text-dim font-mono">
                                    {new Date(
                                        post.publishedAt
                                    ).toLocaleDateString()}
                                </p>
                            </div>
                            <RowQuickActions
                                editHref={`/x/artposts/edit/${post.slug}`}
                                disabled={actions.rowBusy === post._id}
                                onDelete={() =>
                                    actions.requestDelete({
                                        id: post._id,
                                        title: post.title,
                                        noun: 'art post',
                                        run: async () => {
                                            const response = await fetch(
                                                `/api/artposts/${post.slug}`,
                                                { method: 'DELETE' }
                                            )
                                            if (!response.ok) {
                                                throw new Error(
                                                    'Failed to delete art post'
                                                )
                                            }
                                        },
                                    })
                                }
                            />
                        </article>
                    ))}
                </div>
            </ContentListPanel>

            <ConfirmDialog
                open={!!actions.pendingDelete}
                loading={actions.deleting}
                title="Delete this art post?"
                description={
                    <>
                        “{actions.pendingDelete?.title}” will be permanently
                        removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void actions.confirmDelete()}
                onCancel={actions.cancelDelete}
            />
        </AdminShell>
    )
}
