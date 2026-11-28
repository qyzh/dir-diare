import type { Post } from '@/lib/server/content/posts'
import { toSurvey } from '@/lib/shared/survey-entries'
import FooterSurvey from '../scenes/footer-survey'

/**
 * Site footer with zero DB queries: pass `posts` on `/` to render the full
 * rising valley with pinned entries; omit `posts` on inner pages for the
 * compact shallow ground ridge.
 */
export default function Footer({ posts }: { posts?: readonly Post[] }) {
    const survey = posts ? toSurvey(posts) : null

    return (
        // -mb-8 cancels the layout's bottom padding (p-8), so the valley strip
        // carries its own bottom spacing cleanly across viewports.
        <footer className="mt-8 -mb-8 text-xs" role="contentinfo">
            <FooterSurvey survey={survey} year={new Date().getFullYear()} />
        </footer>
    )
}
