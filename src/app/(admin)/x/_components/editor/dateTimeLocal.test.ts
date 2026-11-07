import { expect, it } from 'vitest'

import { fromDateTimeLocal, toDateTimeLocal } from './dateTimeLocal'

it('round-trips an ISO timestamp through a datetime-local value', () => {
    const local = toDateTimeLocal('2026-01-02T03:04:00.000Z')
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    expect(fromDateTimeLocal(local)).toBe('2026-01-02T03:04:00.000Z')
})

it('treats empty and invalid values as no date', () => {
    expect(toDateTimeLocal('')).toBe('')
    expect(toDateTimeLocal('nope')).toBe('')
    expect(fromDateTimeLocal('')).toBeUndefined()
    expect(fromDateTimeLocal('nope')).toBeUndefined()
})
