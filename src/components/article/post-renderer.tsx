import { MDXRemote } from 'next-mdx-remote/rsc'
import Link from 'next/link'
import { citationLabels } from '@/lib/shared/citations'
import { serverMdxOptions } from '@/lib/server/mdx-options'
import { formatDate } from '@/lib/shared/utils'
import type { Post, RelatedPost } from '@/lib/server/content/posts'
import Cite, { type CiteProps } from '@/components/mdx/cite'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import Footer from '@/components/shell/footer'
import SelectionShare from '@/components/share/selection-share'
import { useMDXComponents } from '../../../mdx-components'
import ArticleProgress from './article-progress'
import ArticleFooter from './article-footer'
import RelatedPosts from './related-posts'
import PostJsonLd from './post-json-ld'
import { BreadcrumbJsonLd } from './json-ld'
import PostTOC from './post-toc'
import PostCitation from './post-citation'

const components = useMDXComponents()

interface PostRendererProps {
    post: Post
    relatedPosts?: RelatedPost[]
    isDraftPreview?: boolean
}

/** A journal post. Projects have their own renderer (`ArtPostRenderer`). */
export default function PostRenderer({
    post,
    relatedPosts,
    isDraftPreview,
}: PostRendererProps) {
    const citation = post.citation
    // References are listed A-Z, so source n={2} may read as [4]; cites show the listed number.
    const labels = citationLabels(citation)
    const ListedCite = (props: CiteProps) => (
        <Cite
            {...props}
            shownAs={
                props.n !== undefined ? labels.get(String(props.n)) : undefined
            }
        />
    )
    const articleComponents = labels.size
        ? { ...components, Cite: ListedCite, Citation: ListedCite }
        : components
    const formattedDate = post.publishedAt
        ? formatDate(post.publishedAt)
        : 'Unknown date'

    const tags: string[] = Array.isArray(post.tags) ? post.tags : []

    const revised = Boolean(
        post.updatedAt && post.updatedAt !== post.publishedAt
    )
    const words = post.content.trim().split(/\s+/).length
    const readingMinutes = Math.max(1, Math.round(words / 200))

    return (
        <>
            <ArticleProgress />
            <main>
                {isDraftPreview && (
                    <div className="mb-6 flex flex-wrap items-center gap-3 border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                        <span className="inline-flex items-center rounded-[2px] border border-warning/40 px-2 py-0.5 text-xs tracking-wide">
                            Draft
                        </span>
                        <span className="text-warning/90">
                            Only you can see this draft. Search engines do not
                            index it.
                        </span>
                        <Link
                            href={`/x/posts/edit/${post.slug}`}
                            className="underline underline-offset-4 hover:text-text-bright"
                        >
                            Edit in /x
                        </Link>
                    </div>
                )}
                {!isDraftPreview && (
                    <>
                        <PostJsonLd post={post} type="writing" />
                        <BreadcrumbJsonLd
                            items={[
                                { name: 'Home', path: '/' },
                                { name: 'Journal', path: '/w' },
                                {
                                    name:
                                        post.title ||
                                        post.slug.replace(/-/g, ' '),
                                    path: `/w/${post.slug}`,
                                },
                            ]}
                        />
                    </>
                )}

                <PageHeader
                    size="entry"
                    title={post.title || post.slug.replace(/-/g, ' ')}
                    sprite={{
                        src: '/images/dirpen.png',
                        width: 32,
                        height: 34,
                    }}
                    description={post.summary}
                    note={
                        post.publishedAt
                            ? `written ${formattedDate}${revised ? `, revised ${formatDate(post.updatedAt!)}` : ''}`
                            : null
                    }
                    command={`cat ~/w/${post.slug}`}
                    count={`${readingMinutes} min read`}
                />

                <PostTOC />

                {/* Body — continues cascade (header 2 lines at 80ms → body 160ms) */}
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="pt-8">
                            <article className="journal-article-body max-w-[68ch] mx-auto overflow-visible">
                                <MDXRemote
                                    source={post.content}
                                    components={articleComponents}
                                    options={{ mdxOptions: serverMdxOptions }}
                                />
                            </article>
                        </div>
                    </TStaggerLine>
                    {citation && (
                        <TStaggerLine index={2} className="block">
                            <PostCitation citation={citation} />
                        </TStaggerLine>
                    )}
                    <TStaggerLine index={3} className="block">
                        <ArticleFooter
                            backHref="/w"
                            backLabel="Back to journal"
                            tags={tags}
                            slug={isDraftPreview ? undefined : post.slug}
                            kudos={post.kudos ?? 0}
                            share={{
                                kind: 'post',
                                slug: post.slug,
                                title: post.title,
                                summary: post.summary,
                                path: `/w/${post.slug}`,
                                date: post.publishedAt,
                            }}
                        >
                            {relatedPosts && relatedPosts.length > 0 ? (
                                <RelatedPosts
                                    posts={relatedPosts}
                                    tags={tags}
                                />
                            ) : null}
                        </ArticleFooter>
                    </TStaggerLine>
                </TStagger>
                <SelectionShare slug={post.slug} title={post.title} />
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
