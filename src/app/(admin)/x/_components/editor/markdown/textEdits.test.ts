import { describe, expect, it } from 'vitest'
import {
    MDX_ACTIONS,
    MDX_GROUPS,
    TOOLBAR_ACTIONS,
    type ToolbarActionId,
} from './editorActions'
import {
    appendText,
    applyMdxAction,
    applyToolbarAction,
    changedRange,
    insertText,
    shortcutCommand,
} from './textEdits'

const action = (id: ToolbarActionId) =>
    TOOLBAR_ACTIONS.find((a) => a.id === id)!
const mdx = (title: string) => MDX_ACTIONS.find((a) => a.title === title)!
const at = (start: number, end = start) => ({ start, end })

describe('inserting text', () => {
    it('replaces the selection and puts the caret after the snippet', () => {
        expect(insertText('one two', at(4, 7), 'three')).toEqual({
            text: 'one three',
            selection: at(9),
        })
    })

    it('appends on a new line when no textarea is shown', () => {
        expect(appendText('one', '![a](u)')).toBe('one\n![a](u)\n')
        expect(appendText('one\n', '![a](u)')).toBe('one\n![a](u)\n')
    })
})

describe('toolbar actions', () => {
    it('wraps the selection and keeps it selected', () => {
        expect(applyToolbarAction('a word', at(2, 6), action('bold'))).toEqual({
            text: 'a **word**',
            selection: at(4, 8),
        })
    })

    it('wraps a placeholder when nothing is selected', () => {
        expect(applyToolbarAction('', at(0), action('link'))).toEqual({
            text: '[link text](url)',
            selection: at(1, 10),
        })
    })

    it('prefixes the current line and selects the placeholder', () => {
        expect(applyToolbarAction('one\ntwo', at(6), action('h2'))).toEqual({
            text: 'one\n## Headingtwo',
            selection: at(7, 14),
        })
    })

    it('prefixes the line a selection starts on and keeps it selected', () => {
        expect(
            applyToolbarAction('one\nsay hello', at(8, 13), action('quote'))
        ).toEqual({
            text: 'one\n> say hello',
            selection: at(10, 15),
        })
    })

    it('starts a code block on its own line', () => {
        expect(applyToolbarAction('x', at(1), action('codeBlock')).text).toBe(
            'x\n```\ncode\n```'
        )
        expect(applyToolbarAction('x\n', at(2), action('codeBlock')).text).toBe(
            'x\n```\ncode\n```'
        )
        expect(applyToolbarAction('', at(0), action('codeBlock')).text).toBe(
            '```\ncode\n```'
        )
    })

    it('inserts a divider in place of the selection', () => {
        expect(applyToolbarAction('ab', at(1), action('divider'))).toEqual({
            text: 'a\n\n---\n\nb',
            selection: at(8),
        })
    })
})

describe('MDX actions', () => {
    it('inserts the sample snippet when nothing is selected', () => {
        expect(applyMdxAction('', at(0), mdx('TagUser')).text).toBe(
            '<TagUser>username</TagUser>'
        )
    })

    it('puts the trimmed selection inside the snippet', () => {
        expect(
            applyMdxAction('a  big  b', at(1, 8), mdx('Mark: yellow')).text
        ).toBe('a<mark color="yellow">big</mark>b')
        expect(
            applyMdxAction('note', at(0, 4), mdx('Callout: info')).text
        ).toBe('\n<Callout type="info">\nnote\n</Callout>\n')
        expect(
            applyMdxAction(
                'Ref',
                at(0, 3),
                mdx('Citation: in-text reference pointer (<Cite />)')
            ).text
        ).toBe('<Cite>Ref</Cite>')
    })

    it('fills circle, underline and annotation snippets the same way', () => {
        for (const title of [
            'Circle: red',
            'Underline: green',
            'Annotation: accent, left',
        ])
            expect(applyMdxAction('word', at(0, 4), mdx(title)).text).toMatch(
                />word<\/\w+>$/
            )
    })
})

describe('image actions', () => {
    const titles = [
        ['Image: normal (column)', 'normal'],
        ['Image: wide (outflow)', 'wide'],
        ['Image: full width', 'full'],
    ] as const

    it('inserts the snippet unchanged when nothing is selected', () => {
        for (const [title, span] of titles)
            expect(applyMdxAction('', at(0), mdx(title)).text).toBe(
                `\n<Image src="" alt="" caption="" span="${span}" />\n`
            )
    })

    it('turns the selection into the caption and keeps the span', () => {
        for (const [title, span] of titles)
            expect(applyMdxAction('a cap', at(0, 5), mdx(title)).text).toBe(
                `\n<Image src="" alt="" caption="a cap" span="${span}" />\n`
            )
    })

    it('quotes a selection that holds double quotes with single quotes', () => {
        expect(
            applyMdxAction(
                'my "quoted" cap',
                at(0, 15),
                mdx('Image: wide (outflow)')
            ).text
        ).toBe(
            `\n<Image src="" alt="" caption='my "quoted" cap' span="wide" />\n`
        )
    })

    it('lists the image group, and every group has an action', () => {
        expect(MDX_GROUPS).toContain('image')
        for (const group of MDX_GROUPS)
            expect(MDX_ACTIONS.some((a) => a.group === group)).toBe(true)
    })
})

describe('keyboard shortcuts', () => {
    const press = (key: string, shift = false, mod = true) =>
        shortcutCommand(key, { mod, shift })

    it('maps the standard editor keys', () => {
        expect(press('z')).toBe('undo')
        expect(press('Z', true)).toBe('redo')
        expect(press('y')).toBe('redo')
        expect(press('x', true)).toBe('strike')
        expect(press('b')).toBe('bold')
        expect(press('i')).toBe('italic')
        expect(press('k')).toBe('link')
    })

    it('ignores keys without Ctrl or Cmd, and plain cut', () => {
        expect(press('b', false, false)).toBeNull()
        expect(press('x')).toBeNull()
    })
})

describe('changed range', () => {
    it('finds an insertion', () => {
        expect(changedRange('one two', 'one big two')).toEqual(at(4, 8))
    })

    it('finds a deletion as an empty range at the cut', () => {
        expect(changedRange('one big two', 'one two')).toEqual(at(4))
    })

    it('finds a replacement', () => {
        expect(changedRange('one two three', 'one 2 three')).toEqual(at(4, 5))
    })

    it('handles edits at the start and the end', () => {
        expect(changedRange('two', 'one two')).toEqual(at(0, 4))
        expect(changedRange('one', 'one two')).toEqual(at(3, 7))
        expect(changedRange('one two', 'two')).toEqual(at(0))
        expect(changedRange('one two', 'one')).toEqual(at(3))
    })

    it('handles a whole-text change and empty texts', () => {
        expect(changedRange('abc', 'xyz')).toEqual(at(0, 3))
        expect(changedRange('', 'abc')).toEqual(at(0, 3))
        expect(changedRange('abc', '')).toEqual(at(0))
    })

    it('does not count the same characters twice', () => {
        expect(changedRange('aa', 'aaa')).toEqual(at(2, 3))
        expect(changedRange('aaa', 'aa')).toEqual(at(2))
    })

    it('gives an empty range at the end for identical texts', () => {
        expect(changedRange('same', 'same')).toEqual(at(4))
    })
})
