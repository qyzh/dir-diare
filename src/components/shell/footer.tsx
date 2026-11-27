import { getAllPublishedPosts } from '@/lib/server/content/posts'
import { toSurvey } from '@/lib/shared/survey-entries'
import FooterSurvey from '../scenes/footer-survey'

export default async function Footer() {
    const survey = toSurvey(await getAllPublishedPosts())

    return (
        // -mb-8 cancels the layout's bottom padding (p-8), so the valley strip
        // carries its own bottom spacing cleanly across viewports.
        <footer className="mt-8 -mb-8 text-xs" role="contentinfo">
            <FooterSurvey survey={survey} year={new Date().getFullYear()} />
        </footer>
    )
}
