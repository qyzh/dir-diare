'use client'

import { useEffect, useState } from 'react'

export interface NavCounts {
    posts?: number
    draftPosts?: number
    notes?: number
    songs?: number
    art?: number
    tags?: number
}

// Every admin page mounts its own shell, so the last counts are kept here and
// the rail shows them straight away while fresh ones load.
let cached: NavCounts = {}

async function list(url: string): Promise<{ status?: string }[] | null> {
    try {
        const response = await fetch(url)
        if (!response.ok) return null
        return (await response.json()) as { status?: string }[]
    } catch {
        return null
    }
}

/** Item counts for the admin rail; a failed request leaves its count blank. */
export function useNavCounts(): NavCounts {
    const [counts, setCounts] = useState<NavCounts>(cached)

    useEffect(() => {
        let live = true
        void Promise.all([
            list('/api/posts'),
            list('/api/noteqs'),
            list('/api/songs'),
            list('/api/artposts'),
            list('/api/tags'),
        ]).then(([posts, notes, songs, art, tags]) => {
            if (!live) return
            cached = {
                posts: posts?.length,
                draftPosts: posts?.filter((p) => p.status === 'draft').length,
                notes: notes?.length,
                songs: songs?.length,
                art: art?.length,
                tags: tags?.length,
            }
            setCounts(cached)
        })
        return () => {
            live = false
        }
    }, [])

    return counts
}
