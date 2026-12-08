'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Tag01Icon } from '@hugeicons/core-free-icons'
import Button from '@/components/ui/button'
import AdminShell from '../_components/shell/AdminShell'
import ContentListPanel from '../_components/list/ContentListPanel'
import ContentRow from '../_components/list/ContentRow'
import RowQuickActions from '../_components/list/RowQuickActions'
import { inputClassName } from '../_components/ui/formStyles'
import ConfirmDialog from '../_components/ui/ConfirmDialog'
import { tagAdmin } from '../_components/content/kinds/tags'
import { editHref } from '../_components/content/contentEditor'
import { useContentList } from '../_components/content/useContentList'
import { useContentActions } from '../_components/list/useContentActions'
import { useSearchFilter } from '../_components/list/useSearchFilter'
import { resolveHugeIcon } from '@/lib/shared/icon-registry'
import type { Tag } from '@/lib/server/content/tags'

function TagIcon({ name }: { name?: string }) {
    if (!name) return null
    const Icon = resolveHugeIcon(name)
    return <HugeiconsIcon icon={Icon} size={14} className="text-text-mid" />
}

export default function TagsManagePage() {
    const { data: tags, isLoading, error, refresh } = useContentList(tagAdmin)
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
            title="Tags"
            note={isLoading ? null : `${tags.length} in use`}
            actions={
                <Link href={tagAdmin.paths.create}>
                    <Button variant="primary" className="pointer-coarse:h-11">
                        New tag
                    </Button>
                </Link>
            }
        >
            <div className="flex justify-end">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, slug or description"
                    aria-label="Search tags"
                    className={`${inputClassName} md:w-72`}
                />
            </div>

            <ContentListPanel
                command="ls ~/t"
                count={`${filtered.length} tag${filtered.length === 1 ? '' : 's'}`}
                isLoading={isLoading}
                error={error}
                isEmpty={filtered.length === 0}
                emptyText={
                    query.trim() ? 'No tags match this search.' : 'No tags yet.'
                }
                emptyHint={
                    query.trim()
                        ? 'Try a shorter search.'
                        : 'Tags group posts and appear as folders on the site.'
                }
                emptyIcon={Tag01Icon}
                emptyAction={
                    !query.trim() && (
                        <Link href={tagAdmin.paths.create}>
                            <Button variant="secondary">
                                Create your first tag
                            </Button>
                        </Link>
                    )
                }
            >
                <div>
                    {filtered.map((tag) => (
                        <ContentRow
                            key={tag._id}
                            href={editHref(tagAdmin, tag)}
                            title={tag.name}
                            meta={tag.description || 'No description'}
                            busy={actions.rowBusy === tag._id}
                            leading={
                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-line bg-bg-card text-text-mid">
                                    {tag.icon ? (
                                        <TagIcon name={tag.icon} />
                                    ) : (
                                        <HugeiconsIcon
                                            icon={Tag01Icon}
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    )}
                                </span>
                            }
                            actions={
                                <RowQuickActions
                                    disabled={actions.rowBusy === tag._id}
                                    onDelete={() =>
                                        actions.requestDelete({
                                            id: tag._id,
                                            title: tag.name,
                                            noun: 'tag',
                                            run: () =>
                                                tagAdmin.api.remove(tag._id),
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
