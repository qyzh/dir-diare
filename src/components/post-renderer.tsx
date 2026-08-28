import { MDXRemote } from 'next-mdx-remote/rsc'
import { useMDXComponents, DitherAttractiveImage } from '../../mdx-components'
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
}: {
    post: any
    type: 'art' | 'writing'
    relatedPosts?: RelatedPost[]
}) {
    const formattedDate = post.publishedAt
        ? formatDate(post.publishedAt)
        : 'Unknown date'

    const tags: string[] = Array.isArray(post.tags) ? post.tags : []

    const isArt = type === 'art'
    const backHref = isArt ? '/l' : '/w'
    const renderComponents = isArt
        ? components
        : {
              ...components,
              img: DitherAttractiveImage,
              Image: DitherAttractiveImage,
          }

    return (
        <>
            <ArticleProgress />
            <main>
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

                    <TStagger>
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

                {/* Body */}
                <div className="pt-8">
                    <article className="journal-article-body">
                        <MDXRemote
                            source={post.content}
                            components={renderComponents}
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

                {/* Citation */}
                {post.citation && <PostCitation citation={post.citation} />}

                {/* Related Posts */}
                {!isArt && relatedPosts && relatedPosts.length > 0 && (
                    <RelatedPosts posts={relatedPosts} />
                )}

                {/* Footer */}
                <ArticleFooter
                    backHref={backHref}
                    backLabel={isArt ? 'Back to Art' : 'back to journal'}
                    tags={tags}
                    publishedAt={formattedDate}
                    copyUrl={`${SITE_URL}/${isArt ? 'l' : 'w'}/${post.slug}`}
                    slug={isArt ? undefined : post.slug}
                    kudos={post.kudos ?? 0}
                />
            </main>
        </>
    )
}
