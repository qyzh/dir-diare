'use client'

import { Post } from '@/lib/posts'
import { ArtPost } from '@/lib/artpost'
import { Note } from '@/lib/noteq'
import Link from 'next/link'
import { ListingLine } from '@/components/page-header'
import AdminShell from './_components/AdminShell'
import AdminDashboardCards from './_components/AdminDashboardCards'
import { useAdminData } from './_components/useAdminData'

export default function AdminDashboard() {
    const posts = useAdminData<Post>('/api/posts')
    const artPosts = useAdminData<ArtPost>('/api/artposts')
    const notes = useAdminData<Note>('/api/noteqs')

    if (posts.error || artPosts.error || notes.error) {
        const message = posts.error || artPosts.error || notes.error
        return (
            <AdminShell title="Overview">
                <p role="alert" className="pt-6 text-sm text-danger">
                    {message}
                </p>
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

    const draftCount = posts.data.filter((p) => p.status === 'draft').length

    return (
        <AdminShell
            title="Overview"
            note={
                isLoading
                    ? null
                    : draftCount
                      ? `${draftCount} draft${draftCount > 1 ? 's' : ''} waiting`
                      : 'all caught up'
            }
        >
            {isLoading ? (
                <div
                    className="space-y-8 pt-2"
                    aria-busy="true"
                    aria-label="Loading overview"
                >
                    <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">
                        {['posts', 'notes', 'art'].map((key) => (
                            <div key={key} className="bg-bg px-5 py-5">
                                <div className="h-12 w-16 bg-bg-hover motion-safe:animate-pulse" />
                                <div className="mt-3 h-3 w-14 bg-bg-hover motion-safe:animate-pulse" />
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="space-y-10 pt-2">
                    <AdminDashboardCards
                        postsCount={posts.data.length}
                        draftCount={draftCount}
                        notesCount={notes.data.length}
                        artCount={artPosts.data.length}
                    />

                    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
                        {[
                            {
                                title: 'Latest posts',
                                command: 'ls -t ~/w | head',
                                items: recentPosts,
                                href: '/x/posts',
                            },
                            {
                                title: 'Latest notes',
                                command: 'ls -t ~/n | head',
                                items: recentNotes,
                                href: '/x/noteqs',
                            },
                            {
                                title: 'Latest projects',
                                command: 'ls -t ~/l | head',
                                items: recentArt,
                                href: '/x/artposts',
                            },
                        ].map((group) => (
                            <section key={group.title}>
                                <ListingLine
                                    command={group.command}
                                    count={null}
                                    className="mt-0"
                                />
                                {group.items.length === 0 ? (
                                    <p className="py-5 text-sm text-text-dim">
                                        Nothing here yet.
                                    </p>
                                ) : (
                                    <ul>
                                        {group.items.map((item) => (
                                            <li
                                                key={item.id}
                                                className="group relative flex items-center gap-3 border-b border-line/60 px-1 py-2.5 transition-colors duration-150 hover:bg-bg-card"
                                            >
                                                <Link
                                                    href={item.editHref}
                                                    className="min-w-0 flex-1 truncate font-serif text-lg text-text-mid transition-colors duration-150 after:absolute after:inset-0 after:content-[''] group-hover:text-text-bright focus-visible:outline-none focus-visible:after:ring-1 focus-visible:after:ring-accent"
                                                >
                                                    {item.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Link
                                    href={group.href}
                                    className="mt-2 inline-flex min-h-8 items-center text-sm text-text-dim transition-colors duration-150 hover:text-accent"
                                >
                                    All {group.title.replace('Latest ', '')}
                                </Link>
                            </section>
                        ))}
                    </div>
                </div>
            )}
        </AdminShell>
    )
}
