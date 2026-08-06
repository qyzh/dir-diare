export function formatDate(
    date: string | Date,
    format: 'short' | 'long' = 'short'
) {
    const dateString = typeof date === 'string' ? date : date.toISOString()
    const targetDate = dateString.includes('T')
        ? new Date(dateString)
        : new Date(`${dateString}T00:00:00`)

    const formatOptions: Intl.DateTimeFormatOptions = {
        month: format === 'short' ? 'short' : 'long',
        day: 'numeric',
        year: 'numeric',
    }

    return targetDate.toLocaleDateString('en-us', formatOptions)
}
