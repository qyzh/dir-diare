/**
 * Display-only author handle (byline, fallbacks, og authors).
 * NOT used for auth — access is gated by numeric GitHub id
 * (ADMIN_GITHUB_ID) in src/lib/auth.ts + src/lib/api-helpers.ts.
 */
export const AUTHORIZED_USER = 'qyzh'

export const SITE_URL = 'https://dir.kyxis.my.id'

/** Address printed on share images. */
export const SHARE_HOST = 'dir-diare.vercel.app'

/** Maximum number of related posts shown on a post page */
export const MAX_RELATED_POSTS = 3

/** Length of the auto-generated summary preview in the post editor */
export const SUMMARY_PREVIEW_LENGTH = 100
