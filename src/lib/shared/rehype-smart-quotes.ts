// Simple smart-quote transformer: " -> “ ” and apostrophes where safe.
// Skips code/pre/kbd/samp and inline <code> to keep symbols literal.
function smartQuotesText(value: string): string {
    let res = ''
    for (let i = 0; i < value.length; i++) {
        const ch = value[i]
        if (ch === '"') {
            const prev = value[i - 1] ?? ''
            const next = value[i + 1] ?? ''
            const prevIsStartOrSpaceOrOpen =
                !prev || /\s/.test(prev) || /[[({<'"“‘]/.test(prev)
            const nextIsNonSpace = !!next && !/\s/.test(next)
            const prevIsNonSpace = !!prev && !/\s/.test(prev)
            const isOpening = prevIsStartOrSpaceOrOpen && nextIsNonSpace
            const isClosing =
                prevIsNonSpace &&
                (!next || /\s/.test(next) || /[.,!?;:)\]}>]/.test(next))
            if (isOpening) res += '“'
            else if (isClosing) res += '”'
            else {
                const open = (res.match(/“/g) || []).length
                const close = (res.match(/”/g) || []).length
                res += open > close ? '”' : '“'
            }
        } else if (ch === "'") {
            const prev = value[i - 1] ?? ''
            const next = value[i + 1] ?? ''
            // apostrophe inside word: don't -> don’t
            if (/[A-Za-z0-9]/.test(prev) && /[A-Za-z0-9]/.test(next)) {
                res += '’'
                continue
            }
            const prevIsStartOrSpaceOrOpen =
                !prev || /\s/.test(prev) || /[[({<"“‘]/.test(prev)
            const nextIsNonSpace = !!next && !/\s/.test(next)
            const prevIsNonSpace = !!prev && !/\s/.test(prev)
            const isOpening = prevIsStartOrSpaceOrOpen && nextIsNonSpace
            const isClosing =
                prevIsNonSpace &&
                (!next || /\s/.test(next) || /[.,!?;:)\]}>]/.test(next))
            if (isOpening) res += '‘'
            else if (isClosing) res += '’'
            else {
                const open = (res.match(/‘/g) || []).length
                const close = (res.match(/’/g) || []).length
                res += open > close ? '’' : '‘'
            }
        } else {
            res += ch
        }
    }
    return res
}

export function rehypeSmartQuotes() {
    const skipTags = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style'])
    return (tree: any) => {
        const walk = (node: any, parent: any) => {
            if (!node) return
            // Skip entire code/pre subtrees
            if (
                node.type === 'element' &&
                typeof node.tagName === 'string' &&
                skipTags.has(node.tagName)
            ) {
                return
            }
            // Text node: transform unless parent is a skip tag
            if (node.type === 'text' && typeof node.value === 'string') {
                const parentTag = parent?.tagName
                if (parentTag && skipTags.has(parentTag)) return
                // Also skip JSX code islands (rare) identified by name
                if (parent?.name === 'code' || parent?.name === 'pre') return
                const next = smartQuotesText(node.value)
                if (next !== node.value) node.value = next
                return
            }
            // Recurse into children for any node type (element, root, mdxJsx*)
            const kids: any[] | undefined = node.children
            if (Array.isArray(kids)) {
                for (const child of kids) walk(child, node)
            }
        }
        walk(tree, null)
    }
}

export { smartQuotesText }
