const pad = (n: number) => String(n).padStart(2, '0')

/** ISO timestamp → `YYYY-MM-DDTHH:mm` in local time, for <input type="datetime-local">. */
export function toDateTimeLocal(iso: string): string {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return ''
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Local `datetime-local` value → ISO timestamp, or `undefined` when empty/invalid. */
export function fromDateTimeLocal(value: string): string | undefined {
    const date = new Date(value)
    return value && !Number.isNaN(date.getTime())
        ? date.toISOString()
        : undefined
}
