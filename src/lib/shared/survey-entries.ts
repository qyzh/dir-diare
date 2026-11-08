import { wordCount } from './text-stats'
import { formatDate, parseDate } from './utils'

/** The most pins the footer's map shows; more would crowd the hills. */
export const MAX_PINS = 12

/** One journal entry as the footer's map pins it. */
export interface SurveyEntry {
    slug: string
    title: string
    /** e.g. "Jun 3, 2026" */
    date: string
    words: number
}

export interface Survey {
    /** Pinned entries, oldest first: the newest `MAX_PINS` at most. */
    entries: SurveyEntry[]
    /** All published entries, pinned or not. */
    total: number
    /** The newest entry's date, or null before the first one. */
    lastSurveyed: string | null
}

interface PostLike {
    slug: string
    title: string
    content: string
    publishedAt: string
}

/** Turns published posts, in any order, into what the footer's map shows. */
export function toSurvey(posts: readonly PostLike[], limit = MAX_PINS): Survey {
    const newestFirst = [...posts].sort(
        (a, b) =>
            parseDate(b.publishedAt).getTime() -
            parseDate(a.publishedAt).getTime()
    )
    const entries = newestFirst
        .slice(0, limit)
        .reverse()
        .map((post) => ({
            slug: post.slug,
            title: post.title,
            date: formatDate(post.publishedAt),
            words: wordCount(post.content),
        }))
    return {
        entries,
        total: posts.length,
        lastSurveyed: newestFirst[0]
            ? formatDate(newestFirst[0].publishedAt)
            : null,
    }
}

/** The title block's line about the pins, e.g. "7 entries, one pin each". */
export function pinNote({ entries, total }: Survey): string {
    if (total === 0) return 'no entries yet, no pins'
    if (entries.length < total)
        return `the newest ${entries.length} of ${total} entries pinned`
    return total === 1 ? '1 entry, one pin' : `${total} entries, one pin each`
}
