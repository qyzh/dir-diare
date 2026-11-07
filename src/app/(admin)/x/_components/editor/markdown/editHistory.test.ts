import { describe, expect, it } from 'vitest'
import { record, redo, startHistory, undo } from './editHistory'

describe('edit history', () => {
    it('steps back and forward through recorded text', () => {
        let h = record(record(startHistory('a'), 'ab'), 'abc')
        const back = undo(h)
        expect(back.text).toBe('ab')
        h = back.history
        expect(redo(h).text).toBe('abc')
    })

    it('ignores a record that matches the current entry', () => {
        const h = startHistory('a')
        expect(record(h, 'a')).toBe(h)
    })

    it('drops the redo future when new text is recorded', () => {
        const back = undo(record(startHistory('a'), 'ab')).history
        const h = record(back, 'ax')
        expect(h.entries).toEqual(['a', 'ax'])
        expect(redo(h).text).toBeNull()
    })

    it('reports nothing to undo or redo at either end', () => {
        const h = startHistory('a')
        expect(undo(h)).toEqual({ history: h, text: null })
        expect(redo(h)).toEqual({ history: h, text: null })
    })
})
