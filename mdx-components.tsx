import React, { ComponentPropsWithoutRef, useMemo } from 'react'
import Link from 'next/link'
import { highlight } from 'sugar-high'
import UKCallout from '@/components/ui/ukcallout'
import UKButton from '@/components/ui/ukbtn'
import UKTagUser from '@/components/ui/uktaguser'
import UKCite from '@/components/ui/ukcite'
import Image from 'next/image'
import DitherShader from '@/components/ui/dither-shader'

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
type ButtonProps = ComponentPropsWithoutRef<'button'> & {
    variant?: 'primary' | 'secondary' | 'outline'
    size?: 'sm' | 'md' | 'lg'
}
type ImageProps = {
    src?: string
    alt?: string
    model?: 'blueprint' | 'wsketch' | 'oldsketch' | 'blackboard'
    size?: 'small' | 'medium' | 'large' | 'hero' | 'thumbnail'
    className?: string
    width?: number
    height?: number
    priority?: boolean
    quality?: number
}

function normalizeImageSrc(src: string): string {
    const trimmed = src.trim()
    if (!trimmed) {
        return trimmed
    }

    if (trimmed.startsWith('api/images/')) {
        return `/${trimmed}`
    }

    if (trimmed.startsWith('images/')) {
        return `/${trimmed}`
    }

    const canBeLocalUpload =
        trimmed.startsWith('/api/images/') || trimmed.includes('/api/images/')

    if (!canBeLocalUpload) {
        return trimmed
    }

    try {
        const parsed = new URL(trimmed)
        const isLocalhost =
            parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'

        if (isLocalhost && parsed.pathname.startsWith('/api/images/')) {
            return `${parsed.pathname}${parsed.search}${parsed.hash}`
        }
    } catch {
        // Keep original src when URL parsing fails (likely already a relative path)
    }

    return trimmed
}

const AttractiveImage = ({ src, alt, width, height, priority }: ImageProps) => {
    if (typeof src !== 'string') return null

    const normalizedSrc = normalizeImageSrc(src)

    return (
        <figure className="my-10 mx-auto max-w-full">
            <div className="border border-line bg-bg-card p-2">
                {width && height ? (
                    <Image
                        src={normalizedSrc}
                        alt={alt || ''}
                        width={width}
                        height={height}
                        priority={priority}
                        className="w-full h-auto object-contain"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 720px"
                    />
                ) : (
                    <div className="relative w-full aspect-video">
                        <Image
                            src={normalizedSrc}
                            alt={alt || ''}
                            fill
                            priority={priority}
                            className="object-contain"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 720px"
                        />
                    </div>
                )}
            </div>
            {alt && (
                <figcaption className="mt-2 text-center text-sm text-text-mid">
                    {alt}
                </figcaption>
            )}
        </figure>
    )
}

const DitherAttractiveImage = ({ src, alt, width, height }: ImageProps) => {
    if (typeof src !== 'string') return null

    const normalizedSrc = normalizeImageSrc(src)

    return (
        <figure className="my-10 mx-auto max-w-full">
            <div
                className="relative w-full aspect-video"
                style={
                    width && height
                        ? { aspectRatio: `${width} / ${height}` }
                        : undefined
                }
            >
                <DitherShader src={normalizedSrc} objectFit="contain" />
            </div>
            {alt && (
                <figcaption className="mt-2 text-center text-sm text-text-mid">
                    {alt}
                </figcaption>
            )}
        </figure>
    )
}

const MarkComponent = ({ color = 'yellow', ...props }: MarkProps) => {
    const classNames: Record<string, string> = {
        green: 'bg-emerald-400/20 text-text-bright px-[0.25em]',
        yellow: 'bg-amber-400/20 text-text-bright px-[0.25em]',
        red: 'bg-red-400/20 text-text-bright px-[0.25em]',
    }
    return <mark className={classNames[color]} {...props} />
}

export const BLOCKQUOTE_STYLES: Record<
    NonNullable<BlockquoteProps['model']>,
    string
> = {
    default:
        'flex flex-col justify-center items-start text-left my-6 mx-auto p-4 border-l-2 border-dashed border-accent text-text-main leading-[1.7] italic',
    minimal:
        'flex flex-col justify-center items-start text-left my-6 mx-auto text-text-main leading-[1.7] italic',
    accent: 'flex flex-col justify-center items-start text-left my-6 mx-auto p-6 bg-bg-accent border-1 border border-accent',
    bordered:
        'flex flex-col justify-center items-start text-left my-6 mx-auto p-6 border-dashed border-neutral-800/70 hover:border-line border-1 bg-black/20 transition-all duration-300',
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
    h1: (props: HeadingProps) => (
        <h1
            className="font-serif text-[1.75rem] font-normal text-text-bright leading-[1.2] mt-[2.5em] mb-[0.75em]"
            {...props}
        />
    ),
    h2: (props: HeadingProps) => (
        <h2
            className="font-serif text-[1.375rem] font-normal text-text-bright leading-[1.3] mt-[2em] mb-[0.75em]"
            {...props}
        />
    ),
    h3: (props: HeadingProps) => (
        <h3
            className="font-serif text-[1.125rem] font-normal text-text-mid leading-[1.3] mt-[1.75em] mb-[0.6em]"
            {...props}
        />
    ),
    h4: (props: HeadingProps) => (
        <h4
            className="text-base font-medium text-text-main mt-[1.5em] mb-[0.5em]"
            {...props}
        />
    ),
    p: ({ children, ...props }: ParagraphProps) => {
        const hasBlock = React.Children.toArray(children).some(
            (child) =>
                React.isValidElement(child) &&
                (child.type === AttractiveImage ||
                    child.type === DitherAttractiveImage ||
                    child.type === 'figure' ||
                    child.type === 'div')
        )
        return hasBlock ? (
            <div {...props}>{children}</div>
        ) : (
            <p className="text-text-main leading-[1.7] my-[1.25em]" {...props}>
                {children}
            </p>
        )
    },
    ol: (props: ListProps) => (
        <ol className="text-text-main pl-5 mb-[1.5em]" {...props} />
    ),
    ul: (props: ListProps) => (
        <ul className="text-text-main pl-5 mb-[1.5em]" {...props} />
    ),
    li: (props: ListItemProps) => (
        <li className="text-text-main mb-[0.375em]" {...props} />
    ),
    em: (props: ComponentPropsWithoutRef<'em'>) => (
        <em className="font-fell italic text-text-mid" {...props} />
    ),
    strong: (props: ComponentPropsWithoutRef<'strong'>) => (
        <strong className="text-text-bright font-medium" {...props} />
    ),
    a: ({ href, children, ...props }: AnchorProps) => {
        if (href?.startsWith('/')) {
            return (
                <Link href={href} {...props}>
                    {children}
                </Link>
            )
        }
        if (href?.startsWith('#')) {
            return (
                <a href={href} {...props}>
                    {children}
                </a>
            )
        }
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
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
                className="bg-bg-card px-[0.25em] py-[0.1em] text-sm"
                dangerouslySetInnerHTML={{ __html: codeHTML }}
                {...props}
            />
        )
    },
    pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
        <pre
            className="bg-bg-card border border-line rounded-lg p-4 overflow-x-auto my-[1.5em] text-sm"
            {...props}
        >
            {children}
        </pre>
    ),
    table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
        <div className="overflow-x-auto my-[1.5em]">
            <table
                className="w-full border-collapse text-sm border border-line"
                {...props}
            >
                {children}
            </table>
        </div>
    ),
    th: ({ children, ...props }: ComponentPropsWithoutRef<'th'>) => (
        <th
            className="px-[0.75rem] py-[0.6rem] bg-bg-card text-text-mid font-medium border-b border-line text-left"
            {...props}
        >
            {children}
        </th>
    ),
    td: ({ children, ...props }: ComponentPropsWithoutRef<'td'>) => (
        <td
            className="px-[0.75rem] py-[0.6rem] text-text-main border-b border-line"
            {...props}
        >
            {children}
        </td>
    ),
    tr: ({ children, ...props }: ComponentPropsWithoutRef<'tr'>) => (
        <tr className="border-b border-line" {...props}>
            {children}
        </tr>
    ),
    blockquote: Blockquote,
    Blockquote,
    Quote: Blockquote,
    Callout: ({ type = 'info', children, ...props }: CalloutProps) => (
        <UKCallout type={type} {...props}>
            {children}
        </UKCallout>
    ),
    Button: ({
        variant = 'primary',
        size = 'md',
        className = '',
        children,
        onClick,
        ...props
    }: ButtonProps) => (
        <UKButton
            variant={variant}
            size={size}
            className={className}
            onClick={onClick}
            {...props}
        >
            {children}
        </UKButton>
    ),
    mark: MarkComponent,
    Mark: MarkComponent,
    TagUser: ({ children, ...props }: TagUserProps) => (
        <UKTagUser {...props}>{children}</UKTagUser>
    ),
    Cite: UKCite,
    Citation: UKCite,
    img: AttractiveImage,
    Image: AttractiveImage,
}

declare global {
    type MDXProvidedComponents = typeof components
}

export function useMDXComponents(): MDXProvidedComponents {
    return components
}

export { DitherAttractiveImage, UKCite }
