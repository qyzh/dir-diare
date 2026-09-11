'use client'

import { Post } from '@/lib/posts'
import { ArtPost } from '@/lib/artpost'
import { Note } from '@/lib/noteq'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { PencilEdit01Icon } from '@hugeicons/core-free-icons'
import AdminShell from './_components/AdminShell'
import AdminDashboardCards from './_components/AdminDashboardCards'
import ContentListPanel from './_components/ContentListPanel'
import { useAdminData } from './_components/useAdminData'

export default function AdminDashboard() {
    const posts = useAdminData<Post>('/api/posts')
    const artPosts = useAdminData<ArtPost>('/api/artposts')
    const notes = useAdminData<Note>('/api/noteqs')

    if (posts.error || artPosts.error || notes.error) {
        const message = posts.error || artPosts.error || notes.error
        return (
            <AdminShell title="Admin Dashboard">
                <p className="text-danger font-mono">{message}</p>
            </AdminShell>
        )
    }

    const recentPosts = posts.data.slice(0, 5).map((post) => ({
        id: post._id,
        label: post.title,
        editHref: `/x/posts/edit/${post.slug}`,
    }))

    const recentArt = artPosts.data.slice(0, 5).map((post) => ({
        id: post._id,
        label: post.title,
        editHref: `/x/artposts/edit/${post.slug}`,
    }))

    const recentNotes = notes.data.slice(0, 5).map((item) => ({
        id: item._id,
        label: item.note.slice(0, 72),
        editHref: `/x/noteqs/edit/${item._id}`,
    }))

    const isLoading = posts.isLoading || artPosts.isLoading || notes.isLoading

    return (
        <AdminShell title="Dashboard">
            {isLoading ? (
                <div
                    className="space-y-8"
                    aria-busy="true"
                    aria-label="Loading dashboard"
                >
                    {/* Stat card skeletons */}
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-px bg-line">
                        {['posts', 'notes', 'art'].map((key, i) => (
                            <div
                                key={key}
                                className="bg-bg px-[22px] pt-6 pb-4"
                            >
                                <div
                                    className="mb-3 h-2.5 w-14 bg-bg-hover"
                                    style={{
                                        animation: `shimmer 1.5s ease-in-out ${i * 0.15}s infinite`,
                                    }}
                                />
                                <div
                                    className="h-12 w-20 bg-bg-hover"
                                    style={{
                                        animation: `shimmer 1.5s ease-in-out ${i * 0.15 + 0.1}s infinite`,
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                    {/* Recent list skeletons */}
                    <div className="grid gap-6 lg:grid-cols-3">
                        {[0, 1, 2].map((col) => (
                            <div
                                key={col}
                                className="border border-line bg-bg-card"
                            >
                                <div className="border-b border-line px-[18px] py-[14px]">
                                    <div
                                        className="h-2.5 w-24 bg-bg-hover"
                                        style={{
                                            animation: `shimmer 1.5s ease-in-out ${col * 0.2}s infinite`,
                                        }}
                                    />
                                </div>
                                <div className="space-y-3 px-[18px] py-4">
                                    {[0, 1, 2].map((row) => (
                                        <div
                                            key={row}
                                            className="h-3 bg-bg-hover"
                                            style={{
                                                width: `${85 - row * 18}%`,
                                                animation: `shimmer 1.5s ease-in-out ${col * 0.2 + row * 0.08}s infinite`,
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    <AdminDashboardCards
                        postsCount={posts.data.length}
                        notesCount={notes.data.length}
                        artCount={artPosts.data.length}
                    />

                    <div className="grid gap-6 lg">
                        {[
                            {
                                title: 'Recent Posts',
                                items: recentPosts,
                                href: '/x/posts',
                            },
                            {
                                title: 'Recent Notes',
                                items: recentNotes,
                                href: '/x/noteqs',
                            },
                            {
                                title: 'Recent Art',
                                items: recentArt,
                                href: '/x/artposts',
                            },
                        ].map((group) => (
                            <ContentListPanel
                                key={group.title}
                                title={group.title}
                                isLoading={false}
                                isEmpty={false}
                                emptyText="No items yet."
                                compactBody
                                actions={
                                    <Link
                                        href={group.href}
                                        className="font-mono text-[9px] tracking-[0.12em] uppercase text-text-dim hover:text-accent transition-colors duration-150"
                                    >
                                        All →
                                    </Link>
                                }
                            >
                                {group.items.length === 0 ? (
                                    <p className="px-[18px] py-5 font-mono text-[11px] text-text-dim">
                                        No items yet.
                                    </p>
                                ) : (
                                    <div>
                                        {group.items.map((item, i) => (
                                            <div
                                                key={item.id}
                                                className={`group flex items-center gap-3 px-[18px] py-[10px] ${i < group.items.length - 1 ? 'border-b border-line' : ''}`}
                                            >
                                                <span className="w-4 shrink-0 text-right font-mono text-[9px] tracking-[0.05em] text-text-dim">
                                                    {String(i + 1).padStart(
                                                        2,
                                                        '0'
                                                    )}
                                                </span>
                                                <p className="min-w-0 flex-1 truncate font-serif text-[13px] text-text-mid group-hover:text-text-main transition-colors duration-150">
                                                    {item.label}
                                                </p>
                                                <Link
                                                    href={item.editHref}
                                                    aria-label={`Edit ${item.label}`}
                                                    className="shrink-0 text-text-dim hover:text-accent transition-colors duration-150"
                                                >
                                                    <HugeiconsIcon
                                                        icon={PencilEdit01Icon}
                                                        size={12}
                                                    />
                                                </Link>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ContentListPanel>
                        ))}
                    </div>
                </div>
            )}
        </AdminShell>
    )
}
