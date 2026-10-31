import { MDXRemote } from 'next-mdx-remote/rsc'
import Link from 'next/link'
import { mdxOptions } from '@/lib/mdx'
import { formatDate } from '@/lib/utils'
import type { ArtPost } from '@/lib/artpost'
import type { Post, RelatedPost } from '@/lib/posts'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { PageHeader } from '@/components/page-header'
import Footer from '@/components/footer'
import SelectionShare from '@/components/selection-share'
import { useMDXComponents } from '../../mdx-components'
import ArticleProgress from './article-progress'
import ArticleFooter from './article-footer'
import RelatedPosts from './related-posts'
import PostJsonLd from './post-json-ld'
import PostTOC from './post-toc'
import PostCitation from './post-citation'

const components = useMDXComponents()

type PostRendererProps =
    | {
          type: 'writing'
          post: Post
          relatedPosts?: RelatedPost[]
          isDraftPreview?: boolean
      }
    | { type: 'art'; post: ArtPost }

export default function PostRenderer(props: PostRendererProps) {
    const { post, type } = props
    const writing = props.type === 'writing' ? props : null
    const relatedPosts = writing?.relatedPosts
    const isDraftPreview = writing?.isDraftPreview
    const citation = writing?.post.citation
    const formattedDate = post.publishedAt
        ? formatDate(post.publishedAt)
        : 'Unknown date'

    const tags: string[] = Array.isArray(post.tags) ? post.tags : []

    const isArt = type === 'art'
    const backHref = isArt ? '/l' : '/w'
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
                <PostJsonLd post={post} type={type} />

                <PageHeader
                    size="entry"
                    title={post.title || post.slug.replace(/-/g, ' ')}
                    sprite={
                        isArt
                            ? {
                                  src: '/images/dirhammer.png',
                                  width: 27,
                                  height: 39,
                              }
                            : {
                                  src: '/images/dirpen.png',
                                  width: 32,
                                  height: 34,
                              }
                    }
                    description={post.summary}
                    note={
                        post.publishedAt
                            ? `written ${formattedDate}${revised ? `, revised ${formatDate(post.updatedAt!)}` : ''}`
                            : null
                    }
                    command={`cat ~/${isArt ? 'l' : 'w'}/${post.slug}`}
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
                                    components={components}
                                    options={{ mdxOptions }}
                                />
                            </article>
                        </div>
                    </TStaggerLine>
                    {citation && (
                        <TStaggerLine index={2} className="block">
                            <PostCitation citation={citation} />
                        </TStaggerLine>
                    )}
                    {!isArt && relatedPosts && relatedPosts.length > 0 && (
                        <TStaggerLine index={3} className="block">
                            <RelatedPosts posts={relatedPosts} />
                        </TStaggerLine>
                    )}
                    <TStaggerLine index={4} className="block">
                        <ArticleFooter
                            backHref={backHref}
                            backLabel={
                                isArt ? 'Back to Art' : 'back to journal'
                            }
                            tags={tags}
                            slug={
                                isArt || isDraftPreview ? undefined : post.slug
                            }
                            kudos={writing?.post.kudos ?? 0}
                            share={{
                                kind: 'post',
                                slug: post.slug,
                                title: post.title,
                                summary: post.summary,
                                path: `/${isArt ? 'l' : 'w'}/${post.slug}`,
                            }}
                        />
                    </TStaggerLine>
                </TStagger>
                {!isArt && (
                    <SelectionShare slug={post.slug} title={post.title} />
                )}
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
