import React, { ComponentPropsWithoutRef, useMemo } from 'react'
import Link from 'next/link'
import { highlight } from 'sugar-high'
import Callout from '@/components/mdx/callout'
import Button from '@/components/ui/button'
import TagUser from '@/components/mdx/tag-user'
import Cite from '@/components/mdx/cite'
import AttractiveImage from '@/components/mdx/image'
import Hr from '@/components/mdx/hr'
import AnnotationMark from '@/components/mdx/annotation-mark'

type HeadingProps = ComponentPropsWithoutRef<'h1'>
type ParagraphProps = ComponentPropsWithoutRef<'p'>
type ListProps = ComponentPropsWithoutRef<'ul'>
type ListItemProps = ComponentPropsWithoutRef<'li'>
type AnchorProps = ComponentPropsWithoutRef<'a'>
type BlockquoteProps = ComponentPropsWithoutRef<'blockquote'> & {
    model?: 'default' | 'minimal' | 'accent' | 'bordered'
}
type TagUserProps = {
    children: React.ReactNode
    link?: string
    className?: string
}
type MarkProps = ComponentPropsWithoutRef<'mark'> & {
    color?: 'green' | 'yellow' | 'red'
}
type CalloutProps = ComponentPropsWithoutRef<'div'> & {
    type?: 'info' | 'warning' | 'error' | 'success' | 'important'
}
type StrikeProps = ComponentPropsWithoutRef<'del'> & { note?: string }
type ButtonProps = ComponentPropsWithoutRef<'button'> & {
    variant?: 'primary' | 'secondary' | 'outline'
    size?: 'sm' | 'md' | 'lg'
}

// Same palette as before (emerald/amber/red-400 @ ~20%), painted like a marker stroke:
// uneven pressure, a slightly ragged edge, and it hugs the lower part of the line.
const MARK_RGB: Record<NonNullable<MarkProps['color']>, string> = {
    green: '52, 211, 153',
    yellow: '251, 191, 36',
    red: '248, 113, 113',
}

export const MarkComponent = ({
    color = 'yellow',
    className,
    style,
    ...props
}: MarkProps) => {
    const rgb = MARK_RGB[color] ?? MARK_RGB.yellow
    const markStyle: React.CSSProperties = {
        backgroundColor: 'transparent',
        backgroundImage: `linear-gradient(100deg, rgba(${rgb}, 0.1) 0%, rgba(${rgb}, 0.24) 8%, rgba(${rgb}, 0.18) 55%, rgba(${rgb}, 0.26) 92%, rgba(${rgb}, 0.12) 100%)`,
        backgroundSize: '100% 82%',
        backgroundPosition: '0 78%',
        backgroundRepeat: 'no-repeat',
        borderRadius: '0.35em 0.8em 0.4em 0.9em / 0.8em 0.35em 0.7em 0.4em',
        WebkitBoxDecorationBreak: 'clone',
        boxDecorationBreak: 'clone',
        ...style,
    }
    return (
        <mark
            className={`marker-mark text-text-bright px-[0.3em] -mx-[0.05em]${className ? ` ${className}` : ''}`}
            style={markStyle}
            {...props}
        />
    )
}

export const StrikeComponent = ({
    note,
    className,
    children,
    ...props
}: StrikeProps) => (
    <del
        className={`strike-mark${className ? ` ${className}` : ''}`}
        data-note={note ? '' : undefined}
        {...props}
    >
        {note && (
            <span
                className="strike-mark__note"
                aria-label={`correction: ${note}`}
            >
                {note}
            </span>
        )}
        <span className="strike-mark__text">{children}</span>
    </del>
)

type AnnotationProps = ComponentPropsWithoutRef<'span'> & {
    color?: MarkProps['color']
}

type NoteColor = NonNullable<MarkProps['color']> | 'accent'

const NOTE_RGB: Record<NoteColor, string> = {
    ...MARK_RGB,
    accent: '196, 170, 126',
}

const annotationStyle = (
    color: NoteColor | undefined,
    style: React.CSSProperties | undefined
) =>
    ({
        // The accent ink follows the theme; marker inks stay fixed.
        '--mark-color':
            color === 'accent'
                ? 'var(--color-accent)'
                : `rgb(${NOTE_RGB[color ?? 'red'] ?? NOTE_RGB.red})`,
        ...style,
    }) as React.CSSProperties

type NoteProps = ComponentPropsWithoutRef<'span'> & {
    note?: string
    color?: NoteColor
    position?: 'left' | 'right'
    line?: 'auto' | 'short' | 'long'
}

export const AnnotationComponent = ({
    note,
    color = 'accent',
    position = 'right',
    line = 'auto',
    className,
    style,
    children,
    ...props
}: NoteProps) => (
    <AnnotationMark
        className={`annotation-mark${className ? ` ${className}` : ''}`}
        data-note={note ? '' : undefined}
        data-position={position === 'left' ? 'left' : 'right'}
        data-line={line === 'short' || line === 'long' ? line : 'auto'}
        style={annotationStyle(color, style)}
        {...props}
    >
        {children}
        {note && (
            <span
                className="annotation-mark__tag"
                aria-label={`annotation: ${note}`}
            >
                <span className="annotation-mark__line" aria-hidden="true" />
                <span className="annotation-mark__note" aria-hidden="true">
                    {note}
                </span>
            </span>
        )}
    </AnnotationMark>
)

export const CircleComponent = ({
    color = 'red',
    className,
    style,
    children,
    ...props
}: AnnotationProps) => (
    <span
        className={`circle-mark${className ? ` ${className}` : ''}`}
        style={annotationStyle(color, style)}
        {...props}
    >
        {children}
        <svg
            className="circle-mark__ink"
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
        >
            <path
                pathLength="1"
                d="M 48 3 C 80 -2 100 9 97 23 C 95 38 64 40 35 37 C 8 36 -2 27 3 16 C 7 5 28 1 52 3"
            />
            <path
                pathLength="1"
                d="M 54 2 C 25 -1 2 8 1 21 C 0 35 28 41 59 38 C 90 37 102 26 98 14 C 94 4 74 1 47 2"
            />
        </svg>
    </span>
)

export const UnderlineComponent = ({
    color = 'red',
    className,
    style,
    ...props
}: AnnotationProps) => {
    const ink = NOTE_RGB[color ?? 'red'] ?? NOTE_RGB.red
    const wave = encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 6" preserveAspectRatio="none"><path d="M0 3 Q4 0 8 3 T16 3 T24 3 T32 3 T40 3 T48 3 T56 3 T64 3 T72 3 T80 3 T88 3 T96 3 T104 3" fill="none" stroke="rgb(${ink})" stroke-width="1.5"/></svg>`
    )
    return (
        <span
            className={`underline-mark${className ? ` ${className}` : ''}`}
            style={{
                ...annotationStyle(color, undefined),
                backgroundImage: `url("data:image/svg+xml,${wave}")`,
                ...style,
            }}
            {...props}
        />
    )
}

export const BLOCKQUOTE_STYLES: Record<
    NonNullable<BlockquoteProps['model']>,
    string
> = {
    default:
        'flex flex-col justify-center items-start text-left px-(--inset) border-l-2 border-dashed border-accent text-text-main italic',
    minimal: 'quote-minimal text-left',
    accent: 'quote-accent text-left mr-1',
    bordered: 'quote-bordered text-left',
}

export const Blockquote = ({
    model = 'default',
    className,
    children,
    ...props
}: BlockquoteProps & { 'data-model'?: string }) => {
    const raw = (props as Record<string, unknown>)['data-model'] ?? model
    const variant =
        BLOCKQUOTE_STYLES[raw as keyof typeof BLOCKQUOTE_STYLES] ??
        BLOCKQUOTE_STYLES.default
    const { 'data-model': _dataModel, ...rest } = props as Record<
        string,
        unknown
    >
    void _dataModel
    const mergedClass = className ? `${variant} ${className}` : variant
    return (
        <blockquote className={mergedClass} {...(rest as BlockquoteProps)}>
            {children}
        </blockquote>
    )
}

const components = {
    // PageHeader owns the page's single <h1>; demote MDX top-level headings to <h2>.
    // The prose flow rule in global.css spaces every block; headings set no margins.
    h1: (props: HeadingProps) => (
        <h2
            className="mdx-h1 font-serif text-h1 font-normal text-text-bright leading-[1.2]"
            {...props}
        />
    ),
    h2: (props: HeadingProps) => (
        <h2
            className="mdx-h2 font-serif text-h2 font-normal text-text-bright leading-[1.3]"
            {...props}
        />
    ),
    h3: (props: HeadingProps) => (
        <h3
            className="mdx-h3 font-serif text-h3 font-normal text-text-bright leading-[1.3]"
            {...props}
        />
    ),
    h4: (props: HeadingProps) => (
        <h4
            className="mdx-h4 font-serif text-h4 font-normal text-text-mid leading-[1.3]"
            {...props}
        />
    ),
    p: ({ children, ...props }: ParagraphProps) => {
        const hasBlock = React.Children.toArray(children).some(
            (child) =>
                React.isValidElement(child) &&
                (child.type === AttractiveImage ||
                    child.type === 'figure' ||
                    child.type === 'div')
        )
        return hasBlock ? (
            // Owns the figure's place in the prose flow; the figure sets no margin.
            <div
                className="mdx-figure-wrap w-full flex justify-center"
                {...props}
            >
                {children}
            </div>
        ) : (
            <p className="mdx-p" {...props}>
                {children}
            </p>
        )
    },
    ol: (props: ListProps) => (
        <ol className="mdx-ol text-text-main" {...props} />
    ),
    ul: (props: ListProps) => (
        <ul className="mdx-ul text-text-main" {...props} />
    ),
    li: (props: ListItemProps) => (
        <li className="mdx-li text-text-main" {...props} />
    ),
    em: (props: ComponentPropsWithoutRef<'em'>) => (
        <em
            className="font-fell italic text-text-main md:text-text-bright/90 tracking-[0.01em]"
            {...props}
        />
    ),
    strong: (props: ComponentPropsWithoutRef<'strong'>) => (
        <strong
            className="text-text-bright font-bold tracking-[-0.01em]"
            {...props}
        />
    ),
    a: ({ href, children, className, ...props }: AnchorProps) => {
        // Heading anchors (added by rehype-autolink-headings) are not prose links.
        if (className?.includes('heading-anchor')) {
            return (
                <a href={href} className={className} {...props}>
                    {children}
                </a>
            )
        }
        const cls = (extra = '') =>
            `mdx-link${extra}${className ? ` ${className}` : ''}`
        if (href?.startsWith('/')) {
            return (
                <Link href={href} className={cls()} {...props}>
                    {children}
                </Link>
            )
        }
        if (href?.startsWith('#')) {
            return (
                <a href={href} className={cls()} {...props}>
                    {children}
                </a>
            )
        }
        return (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={cls(' mdx-link--ext')}
                {...props}
            >
                {children}
            </a>
        )
    },
    code: ({ children, ...props }: ComponentPropsWithoutRef<'code'>) => {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        const codeHTML = useMemo(
            () => highlight(children as string),
            [children]
        )
        return (
            <code
                className="mdx-code tracking-[0.02em]"
                dangerouslySetInnerHTML={{ __html: codeHTML }}
                {...props}
            />
        )
    },
    pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
        <pre className="mdx-pre" {...props}>
            {children}
        </pre>
    ),
    table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
        <div className="mdx-table-wrap overflow-x-auto">
            <table className="mdx-table" {...props}>
                {children}
            </table>
        </div>
    ),
    th: ({ children, ...props }: ComponentPropsWithoutRef<'th'>) => (
        <th className="mdx-th" {...props}>
            {children}
        </th>
    ),
    td: ({ children, ...props }: ComponentPropsWithoutRef<'td'>) => (
        <td className="mdx-td" {...props}>
            {children}
        </td>
    ),
    tr: ({ children, ...props }: ComponentPropsWithoutRef<'tr'>) => (
        <tr {...props}>{children}</tr>
    ),
    blockquote: Blockquote,
    Blockquote,
    Quote: Blockquote,
    Callout: ({ type = 'info', children, ...props }: CalloutProps) => (
        <Callout type={type} {...props}>
            {children}
        </Callout>
    ),
    Button: ({
        variant = 'primary',
        size = 'md',
        className = '',
        children,
        onClick,
        ...props
    }: ButtonProps) => (
        <Button
            look="keycap"
            variant={variant}
            size={size}
            className={className}
            onClick={onClick}
            {...props}
        >
            {children}
        </Button>
    ),
    del: StrikeComponent,
    s: StrikeComponent,
    strike: StrikeComponent,
    Strike: StrikeComponent,
    Circle: CircleComponent,
    Annotation: AnnotationComponent,
    Underline: UnderlineComponent,
    u: UnderlineComponent,
    mark: MarkComponent,
    Mark: MarkComponent,
    TagUser: ({ children, ...props }: TagUserProps) => (
        <TagUser {...props}>{children}</TagUser>
    ),
    Cite: Cite,
    Citation: Cite,
    hr: Hr,
    Hr,
    Divider: Hr,
    img: AttractiveImage,
    Image: AttractiveImage,
}

declare global {
    type MDXProvidedComponents = typeof components
}

export function useMDXComponents(): MDXProvidedComponents {
    return components
}

export { Cite }
