import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    Alert02Icon,
    AlignLeftIcon,
    ArrowLeft02Icon,
    ArrowRight02Icon,
    BoldIcon,
    BookBookmark01Icon,
    CancelCircleIcon,
    CheckmarkCircle02Icon,
    CircleIcon,
    CodeIcon,
    Cursor02Icon,
    DashedLine01Icon,
    FileCodeIcon,
    Heading02Icon,
    Heading03Icon,
    HighlighterIcon,
    Image01Icon,
    InformationCircleIcon,
    ItalicIcon,
    Link02Icon,
    Message01Icon,
    MinusSignIcon,
    QuoteDownIcon,
    QuoteUpIcon,
    SquareIcon,
    StarIcon,
    StrikethroughIcon,
    Tag01Icon,
    TextUnderlineIcon,
} from '@hugeicons/core-free-icons'
import { imageJsxSnippet } from '@/lib/shared/mdx-image'

/**
 * What each editor button inserts. Icons are plain data objects, so this
 * table stays free of JSX; `textEdits` reads only the text fields.
 */

export type ToolbarActionId =
    | 'bold'
    | 'italic'
    | 'strike'
    | 'h2'
    | 'h3'
    | 'code'
    | 'codeBlock'
    | 'quote'
    | 'divider'
    | 'link'

export type ToolbarAction = {
    id: ToolbarActionId
    icon: IconSvgObject
    title: string
    group?: string
    wrap?: string[]
    placeholder?: string
    line?: string
    insert?: string
    block?: string
}

export const TOOLBAR_ACTIONS: ToolbarAction[] = [
    {
        icon: BoldIcon,
        id: 'bold',
        title: 'Bold',
        wrap: ['**', '**'],
        placeholder: 'bold text',
    },
    {
        icon: ItalicIcon,
        id: 'italic',
        title: 'Italic',
        wrap: ['*', '*'],
        placeholder: 'italic text',
    },
    {
        icon: StrikethroughIcon,
        id: 'strike',
        title: 'Strikethrough',
        wrap: ['<Strike note="correction">', '</Strike>'],
        placeholder: 'wrong text',
    },
    {
        icon: Heading02Icon,
        id: 'h2',
        title: 'Heading 2',
        line: '## ',
        placeholder: 'Heading',
    },
    {
        icon: Heading03Icon,
        id: 'h3',
        title: 'Heading 3',
        line: '### ',
        placeholder: 'Heading',
    },
    {
        icon: CodeIcon,
        id: 'code',
        title: 'Inline code',
        wrap: ['`', '`'],
        placeholder: 'code',
    },
    {
        icon: FileCodeIcon,
        id: 'codeBlock',
        title: 'Code block',
        block: '```\n',
        placeholder: 'code',
    },
    {
        icon: QuoteUpIcon,
        id: 'quote',
        title: 'Blockquote',
        line: '> ',
        placeholder: 'quote',
    },
    {
        id: 'divider',
        icon: MinusSignIcon,
        title: 'Divider',
        insert: '\n\n---\n\n',
    },
    {
        icon: Link02Icon,
        id: 'link',
        title: 'Link',
        wrap: ['[', '](url)'],
        placeholder: 'link text',
    },
]

export type MdxAction = {
    icon: IconSvgObject
    iconColor?: string
    title: string
    snippet: string
    group: string
}

// MDX component snippet actions — each inserts a ready-to-use JSX snippet
export const MDX_ACTIONS: MdxAction[] = [
    // Callout variants
    {
        group: 'callout',
        icon: InformationCircleIcon,
        iconColor: '#5b8dd9',
        title: 'Callout: info',
        snippet: '\n<Callout type="info">\nYour info here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: Alert02Icon,
        iconColor: 'var(--color-warning)',
        title: 'Callout: warning',
        snippet: '\n<Callout type="warning">\nYour warning here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: CancelCircleIcon,
        iconColor: 'var(--color-danger)',
        title: 'Callout: error',
        snippet: '\n<Callout type="error">\nYour error here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: CheckmarkCircle02Icon,
        iconColor: 'var(--color-success-bright)',
        title: 'Callout: success',
        snippet: '\n<Callout type="success">\nYour success here.\n</Callout>\n',
    },
    {
        group: 'callout',
        icon: StarIcon,
        iconColor: 'var(--color-accent)',
        title: 'Callout: important',
        snippet: '\n<Callout type="important">\nYour note here.\n</Callout>\n',
    },
    // Button variants
    {
        group: 'button',
        icon: Cursor02Icon,
        title: 'Button: primary',
        snippet: '\n<Button variant="primary">Label</Button>\n',
    },
    {
        group: 'button',
        icon: SquareIcon,
        title: 'Button: secondary',
        snippet: '\n<Button variant="secondary">Label</Button>\n',
    },
    {
        group: 'button',
        icon: DashedLine01Icon,
        title: 'Button: outline',
        snippet: '\n<Button variant="outline">Label</Button>\n',
    },
    {
        group: 'quote',
        icon: QuoteDownIcon,
        title: 'Blockquote: accent',
        snippet:
            '\n<Blockquote model="accent">\nQuote text here.\n</Blockquote>\n',
    },
    {
        group: 'quote',
        icon: Message01Icon,
        title: 'Blockquote: bordered',
        snippet:
            '\n<Blockquote model="bordered">\nQuote text here.\n</Blockquote>\n',
    },
    {
        group: 'quote',
        icon: AlignLeftIcon,
        title: 'Blockquote: minimal',
        snippet:
            '\n<Blockquote model="minimal">\nQuote text here.\n</Blockquote>\n',
    },
    // Images: normal column, wide outflow, full width
    {
        group: 'image',
        icon: Image01Icon,
        title: 'Image: normal (column)',
        snippet: imageJsxSnippet('normal'),
    },
    {
        group: 'image',
        icon: Image01Icon,
        iconColor: 'var(--color-accent)',
        title: 'Image: wide (outflow)',
        snippet: imageJsxSnippet('wide'),
    },
    {
        group: 'image',
        icon: Image01Icon,
        iconColor: 'var(--color-accent-bright)',
        title: 'Image: full width',
        snippet: imageJsxSnippet('full'),
    },
    // Mark highlights
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: 'var(--color-warning)',
        title: 'Mark: yellow',
        snippet: '<mark color="yellow">highlighted</mark>',
    },
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: 'var(--color-success-bright)',
        title: 'Mark: green',
        snippet: '<mark color="green">highlighted</mark>',
    },
    {
        group: 'mark',
        icon: HighlighterIcon,
        iconColor: 'var(--color-danger)',
        title: 'Mark: red',
        snippet: '<mark color="red">highlighted</mark>',
    },
    // Hand-drawn circle & wavy underline
    ...(['yellow', 'green', 'red'] as const).flatMap((color) => {
        const iconColor = {
            yellow: 'var(--color-warning)',
            green: 'var(--color-success-bright)',
            red: 'var(--color-danger)',
        }[color]
        return [
            {
                group: 'circle',
                icon: CircleIcon,
                iconColor,
                title: `Circle: ${color}`,
                snippet: `<Circle color="${color}">circled</Circle>`,
            },
            {
                group: 'underline',
                icon: TextUnderlineIcon,
                iconColor,
                title: `Underline: ${color}`,
                snippet: `<Underline color="${color}">underlined</Underline>`,
            },
        ]
    }),
    // Annotation: note + arrow (color x side; line length defaults to auto)
    ...(['accent', 'yellow', 'green', 'red'] as const).flatMap((color) => {
        const iconColor = {
            accent: 'var(--color-accent)',
            yellow: 'var(--color-warning)',
            green: 'var(--color-success-bright)',
            red: 'var(--color-danger)',
        }[color]
        return (['left', 'right'] as const).map((position) => ({
            group: 'annotation',
            icon: position === 'left' ? ArrowLeft02Icon : ArrowRight02Icon,
            iconColor,
            title: `Annotation: ${color}, ${position}`,
            snippet: `<Annotation note="your note" color="${color}" position="${position}" line="auto">annotated</Annotation>`,
        }))
    }),
    // TagUser
    {
        group: 'tag',
        icon: Tag01Icon,
        title: 'TagUser',
        snippet: '<TagUser>username</TagUser>',
    },
    // Citation
    {
        group: 'cite',
        icon: BookBookmark01Icon,
        iconColor: 'var(--color-accent)',
        title: 'Citation: in-text reference pointer (<Cite />)',
        snippet: '<Cite />',
    },
]

/** The order the MDX toolbar shows its groups in. */
export const MDX_GROUPS = [
    'callout',
    'button',
    'quote',
    'image',
    'mark',
    'circle',
    'underline',
    'annotation',
    'tag',
    'cite',
] as const
