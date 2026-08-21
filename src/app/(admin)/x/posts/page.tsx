'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import { Post } from '@/lib/posts'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import RowQuickActions from '../_components/RowQuickActions'
import SegmentedControl, {
    type SegmentOption,
} from '../_components/ui/SegmentedControl'
import StatusBadge from '../_components/ui/StatusBadge'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/formStyles'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'

type Filter = 'all' | 'published' | 'draft'

export default function PostsManagePage() {
    const {
        data: posts,
        isLoading,
        error,
        refresh,
    } = useAdminData<Post>('/api/posts')
    const [filter, setFilter] = useState<Filter>('all')
    const [query, setQuery] = useState('')
    const actions = useContentActions(refresh)

    const filteredPosts = useMemo(() => {
        let result = posts
        if (filter !== 'all') result = result.filter((p) => p.status === filter)
        if (query.trim()) {
            const q = query.trim().toLowerCase()
            result = result.filter(
                (p) =>
                    p.title.toLowerCase().includes(q) ||
                    (p.summary ?? '').toLowerCase().includes(q) ||
                    (p.tags ?? []).some((t) => t.toLowerCase().includes(q))
            )
        }
        return result
    }, [filter, query, posts])

    const filterOptions: SegmentOption<Filter>[] = useMemo(
        () => [
            { value: 'all', label: 'All', count: posts.length },
            {
                value: 'published',
                label: 'Published',
                count: posts.filter((p) => p.status === 'published').length,
            },
            {
                value: 'draft',
                label: 'Draft',
                count: posts.filter((p) => p.status === 'draft').length,
            },
        ],
        [posts]
    )

    const mutateStatus = async (
        post: Post,
        nextStatus: 'draft' | 'published'
    ) => {
        await actions
            .runAction(
                post._id,
                async () => {
                    const response = await fetch(`/api/posts/${post.slug}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            title: post.title,
                            content: post.content,
                            tags: post.tags || [],
                            summary: post.summary || '',
                            author: post.author,
                            status: nextStatus,
                        }),
                    })
                    if (!response.ok) {
                        throw new Error(
                            nextStatus === 'published'
                                ? 'Failed to publish post'
                                : 'Failed to move post to draft'
                        )
                    }
                },
                nextStatus === 'published'
                    ? `“${post.title}” published`
                    : `“${post.title}” moved to draft`
            )
            .catch(() => {}) // errors already surfaced via toast
    }

    return (
        <AdminShell
            title="Manage Posts"
            actions={
                <Link href="/x/posts/create">
                    <UKButton variant="primary">Create New Post</UKButton>
                </Link>
            }
        >
            <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <SegmentedControl
                    ariaLabel="Filter posts by status"
                    options={filterOptions}
                    value={filter}
                    onChange={(v: Filter) => setFilter(v)}
                />
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title, summary, tag…"
                    aria-label="Search posts"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                title={`Posts${query.trim() ? ` · ${filteredPosts.length} match` : ''}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filteredPosts.length === 0}
                emptyText={
                    query.trim() || filter !== 'all'
                        ? 'Nothing matches this filter.'
                        : 'No posts yet.'
                }
                emptyIcon={FileText}
                emptyAction={
                    !query.trim() &&
                    filter === 'all' && (
                        <Link href="/x/posts/create">
                            <UKButton variant="secondary">
                                Write your first post
                            </UKButton>
                        </Link>
                    )
                }
            >
                <div className="space-y-1.5">
                    {filteredPosts.map((post) => (
                        <article
                            key={post._id}
                            className="group flex flex-col justify-between gap-3 border border-line bg-bg px-4 py-3 hover:border-text-dim transition-colors duration-150 lg:flex-row lg:items-center"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2.5 mb-1">
                                    <h3 className="truncate text-[14px] text-text-main font-serif group-hover:text-text-bright transition-colors duration-150">
                                        {post.title}
                                    </h3>
                                    <StatusBadge status={post.status} />
                                </div>
                                <p className="text-[11px] text-text-dim font-mono line-clamp-1">
                                    {post.summary && (
                                        <span>{post.summary}</span>
                                    )}
                                    <span className="ml-2 text-text-muted">
                                        {new Date(
                                            post.publishedAt
                                        ).toLocaleDateString()}
                                    </span>
                                </p>
                            </div>

                            <RowQuickActions
                                editHref={`/x/posts/edit/${post.slug}`}
                                disabled={actions.rowBusy === post._id}
                                onPublish={
                                    post.status === 'draft'
                                        ? () => mutateStatus(post, 'published')
                                        : undefined
                                }
                                onDraft={
                                    post.status === 'published'
                                        ? () => mutateStatus(post, 'draft')
                                        : undefined
                                }
                                onDelete={() =>
                                    actions.requestDelete({
                                        id: post._id,
                                        title: post.title,
                                        noun: 'post',
                                        run: async () => {
                                            const response = await fetch(
                                                `/api/posts/${post.slug}`,
                                                { method: 'DELETE' }
                                            )
                                            if (!response.ok) {
                                                throw new Error(
                                                    'Failed to delete post'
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
                title="Delete this post?"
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
