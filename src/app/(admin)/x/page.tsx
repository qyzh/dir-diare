'use client'

import { Post } from '@/lib/posts'
import { ArtPost } from '@/lib/artpost'
import { noteQ } from '@/lib/noteq'
import AdminShell from './_components/AdminShell'
import AdminDashboardCards from './_components/AdminDashboardCards'
import RecentContentList from './_components/RecentContentList'
import { useAdminData } from './_components/useAdminData'

export default function AdminDashboard() {
    const posts = useAdminData<Post>('/api/posts')
    const artPosts = useAdminData<ArtPost>('/api/artposts')
    const notes = useAdminData<noteQ>('/api/noteqs')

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

                    <div className="grid gap-6 lg:grid-cols-3">
                        <RecentContentList
                            title="Recent Posts"
                            items={recentPosts}
                            manageHref="/x/posts"
                        />
                        <RecentContentList
                            title="Recent Notes"
                            items={recentNotes}
                            manageHref="/x/noteqs"
                        />
                        <RecentContentList
                            title="Recent Art"
                            items={recentArt}
                            manageHref="/x/artposts"
                        />
                    </div>
                </div>
            )}
        </AdminShell>
    )
}
