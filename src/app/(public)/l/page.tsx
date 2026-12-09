import type { Metadata } from 'next'
import { getAllArtPosts } from '@/lib/server/content/art-posts'
import { getImageMetaForSrc } from '@/lib/server/storage/images'
import Footer from '@/components/shell/footer'
import { formatDate } from '@/lib/shared/utils'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import {
    ProjectIndex,
    type ProjectIndexItem,
} from '@/components/article/project-index'
import { buildPageMetadata } from '@/lib/shared/seo'

const PROJECTS_DESCRIPTION =
    'Labs of things, experiments, and other creative works but random.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Projects',
    description: PROJECTS_DESCRIPTION,
    path: '/l',
    ogSummary: PROJECTS_DESCRIPTION,
})

export const revalidate = 3600

export default async function Page() {
    const posts = await getAllArtPosts()
    // Only what the list shows goes to the client, never the project body.
    const blurs = await Promise.all(
        posts.map(
            async (post) => (await getImageMetaForSrc(post.image))?.blurDataURL
        )
    )
    const projects: ProjectIndexItem[] = posts.map(
        (
            { _id, slug, title, summary, publishedAt, image, liveUrl, repoUrl },
            i
        ) => ({
            imageBlur: blurs[i],
            _id,
            slug,
            title,
            summary,
            publishedAt,
            image,
            liveUrl,
            repoUrl,
        })
    )

    return (
        <>
            <main>
                <PageHeader
                    title="Projects"
                    celestial="planet"
                    description="Labs of things, experiments, and other creative works but random."
                    note={
                        posts[0]
                            ? `the latest on ${formatDate(posts[0].publishedAt)}`
                            : null
                    }
                    command="ls -lt ~/l"
                    count={
                        posts.length > 0
                            ? `${posts.length} ${posts.length === 1 ? 'project' : 'projects'}`
                            : null
                    }
                />

                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        {projects.length > 0 ? (
                            <ProjectIndex projects={projects} />
                        ) : (
                            <p className="mt-4 text-sm text-text-muted">
                                No projects yet.
                            </p>
                        )}
                    </TStaggerLine>
                </TStagger>
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
