'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { Image01Icon } from '@hugeicons/core-free-icons'
import type { ArtPost } from '@/lib/server/content/art-posts'
import Button from '@/components/ui/button'
import AdminShell from '../_components/shell/AdminShell'
import ContentListPanel from '../_components/list/ContentListPanel'
import ContentRow from '../_components/list/ContentRow'
import RowQuickActions from '../_components/list/RowQuickActions'
import { formatDate } from '../_components/list/formatDate'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { inputClassName } from '../_components/ui/formStyles'
import { artPostAdmin } from '../_components/content/kinds/artPosts'
import { editHref } from '../_components/content/contentEditor'
import { useContentList } from '../_components/content/useContentList'
import { useContentActions } from '../_components/list/useContentActions'
import { useSearchFilter } from '../_components/list/useSearchFilter'

export default function ArtPostsPage() {
    const {
        data: artPosts,
        isLoading,
        error,
        refresh,
    } = useContentList(artPostAdmin)
    const actions = useContentActions(refresh)
    const { query, setQuery, filtered } = useSearchFilter(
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
            title="Projects"
            note={isLoading ? null : `${artPosts.length} on show`}
            actions={
                <Link href={artPostAdmin.paths.create}>
                    <Button variant="primary" className="pointer-coarse:h-11">
                        New project
                    </Button>
                </Link>
            }
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title or summary"
                    aria-label="Search projects"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                command="ls ~/l"
                count={`${filtered.length} project${filtered.length === 1 ? '' : 's'}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim()
                        ? 'No projects match this search.'
                        : 'No projects yet.'
                }
                emptyHint={query.trim() ? 'Try a shorter search.' : undefined}
                emptyIcon={Image01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href={artPostAdmin.paths.create}>
                            <Button variant="secondary">
                                Add your first project
                            </Button>
                        </Link>
                    )
                }
            >
                <div>
                    {filtered.map((post) => (
                        <ContentRow
                            key={post._id}
                            href={editHref(artPostAdmin, post)}
                            title={post.title}
                            meta={post.summary}
                            date={formatDate(post.publishedAt)}
                            busy={actions.rowBusy === post._id}
                            leading={
                                post.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={post.image}
                                        alt=""
                                        className="h-10 w-16 shrink-0 border border-line bg-bg-header object-contain"
                                    />
                                ) : undefined
                            }
                            actions={
                                <RowQuickActions
                                    disabled={actions.rowBusy === post._id}
                                    onDelete={() =>
                                        actions.requestDelete({
                                            id: post._id,
                                            title: post.title,
                                            noun: 'project',
                                            run: () =>
                                                artPostAdmin.api.remove(
                                                    post.slug
                                                ),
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
                title="Delete this project?"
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
