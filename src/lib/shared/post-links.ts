import { SITE_URL } from './constants'

export const escapeRegExp = (text: string) =>
    text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Matches a link to `/w/<slug>` written in a Post or project: a relative
 * `/w/<slug>` that starts a markdown link, an `href`, or a word, or the same
 * path on the site's own address. The link ends at the slug, optionally
 * followed by a trailing slash, `#heading` or `?query`, so `/w/<slug>-two` and
 * `/w/<slug>/more` are left alone.
 */
function postLinkPattern(slug: string): RegExp {
    const site = escapeRegExp(SITE_URL)
    return new RegExp(
        `(^|[\\s("'<\\[]|${site})/w/${escapeRegExp(slug)}(?=/?(?:$|[\\s)"'>\\]#?]))`,
        'g'
    )
}

/** Whether the text links to the Post at `/w/<slug>`. */
export function linksToPost(text: string, slug: string): boolean {
    return postLinkPattern(slug).test(text)
}

/** The text with every link to `/w/<from>` pointing at `/w/<to>` instead. */
export function relinkPost(text: string, from: string, to: string): string {
    return text.replace(postLinkPattern(from), `$1/w/${to}`)
}
