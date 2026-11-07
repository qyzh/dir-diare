import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import { rehypeSmartQuotes } from './rehype-smart-quotes'

type MdxNode = { type: string; name?: string; children?: MdxNode[] }

// Lowercase JSX mark otherwise bypasses the provided Mark renderer.
function rehypeRenameMark() {
    return (tree: MdxNode) => {
        const walk = (node: MdxNode) => {
            if (
                (node.type === 'mdxJsxTextElement' ||
                    node.type === 'mdxJsxFlowElement') &&
                node.name === 'mark'
            )
                node.name = 'Mark'
            node.children?.forEach(walk)
        }
        walk(tree)
    }
}

// Publication and editor preview deliberately share syntax and plugin ordering.
export const mdxOptions = {
    remarkPlugins: [remarkGfm, remarkFrontmatter],
    rehypePlugins: [
        rehypeSlug,
        rehypeAutolinkHeadings,
        rehypeSmartQuotes,
        rehypeRenameMark,
    ],
}
