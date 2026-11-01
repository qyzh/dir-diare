'use client'

import { postsApi } from '@/lib/admin-api'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { File01Icon } from '@hugeicons/core-free-icons'
import { Post } from '@/lib/posts'
import UKButton from '@/components/ui/ukbtn'
import AdminShell from '../_components/AdminShell'
import ContentListPanel from '../_components/ContentListPanel'
import ContentRow from '../_components/ContentRow'
import RowQuickActions from '../_components/RowQuickActions'
import { formatDate } from '../_components/formatDate'
import SegmentedControl, {
    type SegmentOption,
} from '../_components/ui/SegmentedControl'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/formStyles'
import { useAdminData } from '../_components/useAdminData'
import { useContentActions } from '../_components/useContentActions'
import { useSearchFilter } from '../_components/useSearchFilter'

type Filter = 'all' | 'published' | 'draft'

export default function PostsManagePage() {
    const {
        data: posts,
        isLoading,
        error,
        refresh,
    } = useAdminData<Post>('/api/posts')
    const [filter, setFilter] = useState<Filter>('all')
    const actions = useContentActions(refresh)
    const statusFiltered = useMemo(
        () =>
            filter === 'all' ? posts : posts.filter((p) => p.status === filter),
        [filter, posts]
    )
    const {
        query,
        setQuery,
        filtered: filteredPosts,
    } = useSearchFilter(
        statusFiltered,
        useCallback(
            (p: Post, q: string) =>
                p.title.toLowerCase().includes(q) ||
                (p.summary ?? '').toLowerCase().includes(q) ||
                (p.tags ?? []).some((t) => t.toLowerCase().includes(q)),
            []
        )
    )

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
        await actions.runAction(
            post._id,
            async () => {
                await postsApi.update(
                    post.slug,
                    {
                        title: post.title,
                        content: post.content,
                        tags: post.tags || [],
                        summary: post.summary || '',
                        author: post.author,
                        status: nextStatus,
                    },
                    nextStatus === 'published'
                        ? 'Failed to publish post'
                        : 'Failed to move post to draft'
                )
            },
            nextStatus === 'published'
                ? `“${post.title}” published`
                : `“${post.title}” moved to draft`
        )
    }

    const live = posts.filter((p) => p.status === 'published').length
    const drafts = posts.length - live

    return (
        <AdminShell
            title="Posts"
            note={
                isLoading
                    ? null
                    : `${live} live${drafts ? `, ${drafts} draft${drafts > 1 ? 's' : ''}` : ''}`
            }
            actions={
                <Link href="/x/posts/create">
                    <UKButton variant="primary">New post</UKButton>
                </Link>
            }
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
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
                    placeholder="Search title, summary or tag"
                    aria-label="Search posts"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                command={filter === 'all' ? 'ls ~/w' : `ls ~/w --${filter}`}
                count={`${filteredPosts.length} post${filteredPosts.length === 1 ? '' : 's'}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filteredPosts.length === 0}
                emptyText={
                    query.trim() || filter !== 'all'
                        ? 'No posts match this filter.'
                        : 'No posts yet.'
                }
                emptyHint={
                    query.trim() || filter !== 'all'
                        ? 'Clear the search or pick All to see everything.'
                        : undefined
                }
                emptyIcon={File01Icon}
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
                <div>
                    {filteredPosts.map((post) => (
                        <ContentRow
                            key={post._id}
                            href={`/x/posts/edit/${post.slug}`}
                            title={post.title}
                            status={post.status}
                            meta={
                                (post.tags ?? []).length > 0
                                    ? (post.tags ?? []).join(', ')
                                    : post.summary
                            }
                            date={formatDate(post.publishedAt)}
                            busy={actions.rowBusy === post._id}
                            actions={
                                <RowQuickActions
                                    disabled={actions.rowBusy === post._id}
                                    onPublish={
                                        post.status === 'draft'
                                            ? () =>
                                                  mutateStatus(
                                                      post,
                                                      'published'
                                                  )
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
                                            run: () =>
                                                postsApi.remove(post.slug),
                                        })
                                    }
                                />
                            }
                        />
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
