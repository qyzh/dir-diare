// First three letters of English and Indonesian month names.
const MONTHS: Record<string, number> = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    may: 5,
    mei: 5,
    jun: 6,
    jul: 7,
    aug: 8,
    agu: 8,
    sep: 9,
    oct: 10,
    okt: 10,
    nov: 11,
    dec: 12,
    des: 12,
}

/**
 * A note's date as a string `formatDate` can read, or null when it can't be
 * read. Newer notes store ISO timestamps; older ones were typed by hand as
 * "04 Juli 2025" or "07 november 2025", which `Date` can't parse.
 */
export function toNoteDate(value: string | undefined): string | null {
    const text = value?.trim()
    if (!text) return null
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
        return Number.isNaN(Date.parse(text)) ? null : text
    }
    const match = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(text)
    const month = match && MONTHS[match[2].slice(0, 3).toLowerCase()]
    if (!match || !month) return null
    const day = Number(match[1])
    if (day < 1 || day > 31) return null
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${match[3]}-${pad(month)}-${pad(day)}`
}
