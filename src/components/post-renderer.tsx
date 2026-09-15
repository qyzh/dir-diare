import { MDXRemote } from 'next-mdx-remote/rsc'
import { useMDXComponents } from '../../mdx-components'
import { formatDate } from '@/lib/utils'
import type { RelatedPost } from '@/lib/posts'
import Image from 'next/image'
import ArticleProgress from './article-progress'
import Link from 'next/link'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import ArticleFooter from './article-footer'
import RelatedPosts from './related-posts'
import PostJsonLd from './post-json-ld'
import PostTOC from './post-toc'
import PostCitation from './post-citation'
import { SITE_URL } from '@/lib/constants'
import { TStagger, TStaggerLine } from '@/components/t-stagger'

const components = useMDXComponents()

// Raw HTML `<mark>` in MDX compiles to a literal `<mark>` element, bypassing the
// custom components map. Rename to `<Mark>` so MDX routes it through `components.Mark`.
function rehypeRenameMark() {
    return (tree: any) => {
        const walk = (node: any) => {
            if (!node) return
            if (
                (node.type === 'mdxJsxTextElement' ||
                    node.type === 'mdxJsxFlowElement') &&
                node.name === 'mark'
            ) {
                node.name = 'Mark'
            }
            if (node.children) node.children.forEach(walk)
        }
        walk(tree)
    }
}

export default function PostRenderer({
    post,
    type,
    relatedPosts,
    isDraftPreview,
}: {
    post: any
    type: 'art' | 'writing'
    relatedPosts?: RelatedPost[]
    isDraftPreview?: boolean
}) {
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
                    <div className="mb-6 flex flex-wrap items-center gap-3 border border-line bg-bg-card px-4 py-3 text-sm">
                        <span className="inline-flex items-center rounded-full border border-line bg-bg px-2.5 py-0.5 text-xs tracking-wide text-text-muted">
                            Draft
                        </span>
                        <span className="text-text-muted">
                            Draft — only visible to you
                        </span>
                        <Link
                            href={`/x/posts/edit/${post.slug}`}
                            className="text-accent hover:text-accent/80 underline underline-offset-4"
                        >
                            Edit in /x
                        </Link>
                    </div>
                )}
                <PostTOC />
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
                        <TStaggerLine index={1} className="text-4xl mb-2 block">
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

                {/* Body — continues cascade (header 2 lines at 80ms → body 160ms) */}
                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="pt-8">
                            <article className="journal-article-body">
                                <MDXRemote
                                    source={post.content}
                                    components={components}
                                    options={{
                                        mdxOptions: {
                                            remarkPlugins: [
                                                remarkGfm,
                                                remarkFrontmatter,
                                            ],
                                            rehypePlugins: [
                                                rehypeSlug,
                                                rehypeAutolinkHeadings,
                                                rehypeRenameMark,
                                            ],
                                        },
                                    }}
                                />
                            </article>
                        </div>
                    </TStaggerLine>
                    {post.citation && (
                        <TStaggerLine index={2} className="block">
                            <PostCitation citation={post.citation} />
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
                            publishedAt={formattedDate}
                            copyUrl={`${SITE_URL}/${isArt ? 'l' : 'w'}/${post.slug}`}
                            slug={
                                isArt || isDraftPreview
                                    ? undefined
                                    : post.slug
                            }
                            kudos={post.kudos ?? 0}
                        />
                    </TStaggerLine>
                </TStagger>
            </main>
        </>
    )
}
