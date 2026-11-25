import { MDXRemote } from 'next-mdx-remote/rsc'
import { serverMdxOptions } from '@/lib/server/mdx-options'
import { formatDate } from '@/lib/shared/utils'
import type { ArtPost } from '@/lib/server/content/art-posts'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader, ListingLine } from '@/components/shell/page-header'
import Footer from '@/components/shell/footer'
import { useMDXComponents } from '../../../mdx-components'
import ArticleProgress from './article-progress'
import ArticleFooter from './article-footer'
import PostJsonLd from './post-json-ld'
import { BreadcrumbJsonLd } from './json-ld'
import PostTOC from './post-toc'
import { CoverPlate } from './cover-plate'
import { ProjectLinks } from './project-links'

const components = useMDXComponents()

/**
 * A project page: the page header, the cover pinned on its own graph paper,
 * then the write-up. Journal posts have their own renderer (`PostRenderer`).
 */
export default function ArtPostRenderer({ post }: { post: ArtPost }) {
    const tags: string[] = Array.isArray(post.tags) ? post.tags : []
    const revised = Boolean(
        post.updatedAt && post.updatedAt !== post.publishedAt
    )
    const words = post.content.trim().split(/\s+/).length
    const readingMinutes = Math.max(1, Math.round(words / 200))
    const title = post.title || post.slug.replace(/-/g, ' ')
    const hasLinks = Boolean(post.liveUrl || post.repoUrl)

    return (
        <>
            <ArticleProgress />
            <main>
                <PostJsonLd post={post} type="art" />
                <BreadcrumbJsonLd
                    items={[
                        { name: 'Home', path: '/' },
                        { name: 'Projects', path: '/l' },
                        { name: title, path: `/l/${post.slug}` },
                    ]}
                />

                <PageHeader
                    size="entry"
                    title={title}
                    sprite={{
                        src: '/images/dirhammer.png',
                        width: 27,
                        height: 39,
                    }}
                    description={post.summary}
                    note={
                        post.publishedAt
                            ? `added ${formatDate(post.publishedAt)}${revised ? `, revised ${formatDate(post.updatedAt!)}` : ''}`
                            : null
                    }
                    actions={
                        hasLinks ? (
                            <ProjectLinks
                                liveUrl={post.liveUrl}
                                repoUrl={post.repoUrl}
                            />
                        ) : null
                    }
                />

                {/* Header cascade ends at 80ms; the cover and body follow it. */}
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <CoverPlate src={post.image} alt={title} />
                        <ListingLine
                            command={`cat ~/l/${post.slug}`}
                            count={`${readingMinutes} min read`}
                            className={post.image ? 'mt-2' : 'mt-8'}
                        />
                        <PostTOC />
                    </TStaggerLine>
                    <TStaggerLine index={2} className="block">
                        <div className="pt-8">
                            <article className="journal-article-body max-w-[68ch] overflow-visible">
                                <MDXRemote
                                    source={post.content}
                                    components={components}
                                    options={{ mdxOptions: serverMdxOptions }}
                                />
                            </article>
                        </div>
                    </TStaggerLine>
                    <TStaggerLine index={4} className="block">
                        <ArticleFooter
                            backHref="/l"
                            backLabel="Back to projects"
                            tags={tags}
                            share={{
                                kind: 'post',
                                slug: post.slug,
                                title: post.title,
                                summary: post.summary,
                                path: `/l/${post.slug}`,
                                date: post.publishedAt,
                            }}
                        />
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
