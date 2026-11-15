import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import { citeRefKey } from './citations'
import { rehypeSmartQuotes } from './rehype-smart-quotes'

type MdxAttribute = {
    type: string
    name?: string
    value?: string | null | { type: string; value?: string }
}
type MdxNode = {
    type: string
    name?: string
    attributes?: MdxAttribute[]
    children?: MdxNode[]
}

const isJsxElement = (node: MdxNode) =>
    node.type === 'mdxJsxTextElement' || node.type === 'mdxJsxFlowElement'

const walk = (node: MdxNode, visit: (node: MdxNode) => void) => {
    visit(node)
    node.children?.forEach((child) => walk(child, visit))
}

const attributeText = (node: MdxNode, name: string) => {
    const attr = node.attributes?.find(
        (a) => a.type === 'mdxJsxAttribute' && a.name === name
    )
    return typeof attr?.value === 'string' ? attr.value : undefined
}

/** A number or a plain quoted string, written as a JSX expression: `{2}`, `{'p. 4'}`. */
const LITERAL = /^\s*(?:(-?(?:\d+\.?\d*|\.\d+))|'([^'\\]*)'|"([^"\\]*)")\s*$/

// next-mdx-remote 6 blocks JS by default and drops every `prop={...}`, which turned
// `<Cite n={2} />` into a bare `<Cite />`. Literals carry no code, so pass them on as text.
// This must run before the blocker; next-mdx-remote appends it after these plugins.
function remarkKeepLiteralProps() {
    return (tree: MdxNode) =>
        walk(tree, (node) => {
            if (!isJsxElement(node)) return
            for (const attr of node.attributes ?? []) {
                const value = attr.value
                if (
                    attr.type !== 'mdxJsxAttribute' ||
                    typeof value !== 'object' ||
                    value?.type !== 'mdxJsxAttributeValueExpression'
                )
                    continue
                const match = LITERAL.exec(value.value ?? '')
                if (match) attr.value = match[1] ?? match[2] ?? match[3]
            }
        })
}

// Several cites can point at one source; each needs its own id, and the reference's
// back-link returns to the first. Cite reads `occurrence` to suffix repeats.
function rehypeNumberCites() {
    return (tree: MdxNode) => {
        const seen = new Map<string, number>()
        walk(tree, (node) => {
            if (
                !isJsxElement(node) ||
                (node.name !== 'Cite' && node.name !== 'Citation')
            )
                return
            const key = citeRefKey(
                attributeText(node, 'n'),
                attributeText(node, 'targetId')
            )
            const count = (seen.get(key) ?? 0) + 1
            seen.set(key, count)
            node.attributes = [
                ...(node.attributes ?? []).filter(
                    (a) => a.name !== 'occurrence'
                ),
                {
                    type: 'mdxJsxAttribute',
                    name: 'occurrence',
                    value: `${count}`,
                },
            ]
        })
    }
}

// Lowercase JSX mark otherwise bypasses the provided Mark renderer.
function rehypeRenameMark() {
    return (tree: MdxNode) =>
        walk(tree, (node) => {
            if (isJsxElement(node) && node.name === 'mark') node.name = 'Mark'
        })
}

// Publication and editor preview deliberately share syntax and plugin ordering.
export const mdxOptions = {
    remarkPlugins: [remarkGfm, remarkFrontmatter, remarkKeepLiteralProps],
    rehypePlugins: [
        rehypeSlug,
        rehypeAutolinkHeadings,
        rehypeSmartQuotes,
        rehypeRenameMark,
        rehypeNumberCites,
    ],
}
