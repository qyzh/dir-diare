/** Reads a stored date; a bare `YYYY-MM-DD` is taken as local midnight. */
export function parseDate(date: string | Date): Date {
    const dateString = typeof date === 'string' ? date : date.toISOString()
    return dateString.includes('T')
        ? new Date(dateString)
        : new Date(`${dateString}T00:00:00`)
}

export function formatDate(
    date: string | Date,
    format: 'short' | 'long' = 'short'
) {
    const targetDate = parseDate(date)

    const formatOptions: Intl.DateTimeFormatOptions = {
        month: format === 'short' ? 'short' : 'long',
        day: 'numeric',
        year: 'numeric',
    }

    return targetDate.toLocaleDateString('en-us', formatOptions)
}
