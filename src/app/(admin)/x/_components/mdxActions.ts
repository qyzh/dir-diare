'use server'

import { serialize } from 'next-mdx-remote/serialize'
import type { MDXRemoteSerializeResult } from 'next-mdx-remote'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import { rehypeSmartQuotes } from '@/lib/rehype-smart-quotes'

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

export async function serializeMdx(
    source: string
): Promise<MDXRemoteSerializeResult> {
    return serialize(source, {
        mdxOptions: {
            remarkPlugins: [remarkGfm, remarkFrontmatter],
            rehypePlugins: [
                rehypeSlug,
                rehypeAutolinkHeadings,
                rehypeSmartQuotes,
                rehypeRenameMark,
            ],
        },
    })
}
