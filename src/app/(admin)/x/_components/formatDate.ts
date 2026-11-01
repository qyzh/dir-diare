/** "24 Oct 2026" — the one date format the admin lists use. */
export function formatDate(value: string | Date | undefined | null): string {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}
