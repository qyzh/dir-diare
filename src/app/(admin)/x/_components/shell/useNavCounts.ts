'use client'

import { useEffect, useState } from 'react'
import type { ContentApi } from '@/lib/client/admin-api'
import { artPostAdmin } from '../content/kinds/artPosts'
import { noteAdmin } from '../content/kinds/notes'
import { postAdmin } from '../content/kinds/posts'
import { songAdmin } from '../content/kinds/songs'
import { tagAdmin } from '../content/kinds/tags'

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

/** A failed list leaves its count blank rather than failing the rail. */
const listOrNull = <Doc>(kind: { api: ContentApi<Doc> }) =>
    kind.api.list().catch(() => null)

/** Item counts for the admin rail; a failed request leaves its count blank. */
export function useNavCounts(): NavCounts {
    const [counts, setCounts] = useState<NavCounts>(cached)

    useEffect(() => {
        let live = true
        void Promise.all([
            listOrNull(postAdmin),
            listOrNull(noteAdmin),
            listOrNull(songAdmin),
            listOrNull(artPostAdmin),
            listOrNull(tagAdmin),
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
