/** Saves text as a file through the browser's download, with no server round trip. */
export function downloadTextFile(
    filename: string,
    text: string,
    mime = 'text/markdown;charset=utf-8'
): void {
    const url = URL.createObjectURL(new Blob([text], { type: mime }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}
