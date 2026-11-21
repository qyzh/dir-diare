import { normalizeCitations, type PostCitation } from './citations'
import { toSlug } from './slug'

/** The fields of a Post that go into its Markdown file. A real `Post` fits. */
export type PostMarkdownSource = {
    title: string
    slug: string
    status: 'draft' | 'published'
    content: string
    summary?: string
    tags?: string[]
    publishedAt?: string
    updatedAt?: string
    author?: string
    citation?: PostCitation | PostCitation[] | null
}

const CITATION_KEYS = [
    'author',
    'title',
    'url',
    'publisher',
    'year',
    'note',
] as const

/** A JSON string is a valid YAML double-quoted scalar, so any text is safe. */
const scalar = (value: string) => JSON.stringify(value)

const hasText = (value: string | undefined): value is string =>
    typeof value === 'string' && value.trim() !== ''

/**
 * A Post as a Markdown file: YAML frontmatter, a blank line, then the content
 * exactly as written. Only the listed fields are written, never ids or kudos.
 */
export function postToMarkdown(source: PostMarkdownSource): string {
    const lines: string[] = ['---']
    const add = (key: string, value: string | undefined) => {
        if (hasText(value)) lines.push(`${key}: ${scalar(value)}`)
    }

    add('title', source.title)
    add('slug', source.slug)
    lines.push(`status: ${scalar(source.status)}`)
    add('publishedAt', source.publishedAt)
    add('updatedAt', source.updatedAt)
    add('author', source.author)

    const tags = (source.tags ?? []).filter(hasText)
    if (tags.length > 0) lines.push(`tags: [${tags.map(scalar).join(', ')}]`)

    add('summary', source.summary)

    const citations = normalizeCitations(source.citation)
    if (citations.length > 0) {
        lines.push('citation:')
        for (const citation of citations) {
            let first = true
            for (const key of CITATION_KEYS) {
                const value = citation[key]
                if (!hasText(value)) continue
                lines.push(`${first ? '  - ' : '    '}${key}: ${scalar(value)}`)
                first = false
            }
        }
    }

    lines.push('---', '')
    const { content } = source
    return `${lines.join('\n')}\n${content}${content.endsWith('\n') ? '' : '\n'}`
}

/** `<slug>.md`; a missing slug falls back to the title's slug, then `post`. */
export function postMarkdownFilename(
    source: Pick<PostMarkdownSource, 'slug' | 'title'>
): string {
    const name = source.slug.trim() || toSlug(source.title) || 'post'
    return `${name}.md`
}
