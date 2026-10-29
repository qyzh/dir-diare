import { MDXRemote } from 'next-mdx-remote/rsc'
import Link from 'next/link'
import { mdxOptions } from '@/lib/mdx'
import { formatDate } from '@/lib/utils'
import type { ArtPost } from '@/lib/artpost'
import type { Post, RelatedPost } from '@/lib/posts'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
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

    return (
        <>
            <ArticleProgress />
            <main>
                {isDraftPreview && (
                    <div className="mb-6 flex flex-wrap items-center gap-3 border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                        <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/20 px-2.5 py-0.5 text-xs font-medium tracking-wide text-amber-200">
                            Draft
                        </span>
                        <span className="text-amber-200/90">
                            Draft — only visible to you (noindex)
                        </span>
                        <Link
                            href={`/x/posts/edit/${post.slug}`}
                            className="text-amber-300 hover:text-amber-200 underline underline-offset-4"
                        >
                            Edit in /x
                        </Link>
                    </div>
                )}
                <PostJsonLd post={post} type={type} />

                {/* Header — texts reveal (18) */}
                <header className="border-b border-dashed border-neutral-700">
                    <div className="py-4 text-xs text-neutral-400 gap-2 flex flex-wrap items-center">
                        <time dateTime={post.publishedAt}>{formattedDate}</time>
                        {post.updatedAt &&
                            post.updatedAt !== post.publishedAt && (
                                <>
                                    <time dateTime={post.updatedAt}>
                                        / Revised {formatDate(post.updatedAt)}
                                    </time>
                                </>
                            )}
                    </div>

                    <TStagger delay={80}>
                        <TStaggerLine
                            index={1}
                            className={
                                isArt
                                    ? 'text-[1.9rem] leading-[1.15] md:text-4xl mb-2 block text-wrap-balance'
                                    : 'font-serif text-[1.9rem] leading-[1.15] md:text-4xl mb-2 block text-wrap-balance'
                            }
                        >
                            {post.title || post.slug.replace(/-/g, ' ')}
                        </TStaggerLine>
                        {post.summary && (
                            <TStaggerLine
                                index={2}
                                className="py-4 italic block font-normal text-base"
                            >
                                {post.summary}
                            </TStaggerLine>
                        )}
                    </TStagger>
                </header>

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
