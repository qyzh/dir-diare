/**
 * Calls `onChange` whenever the active theme changes (@wrksz/themes rewrites
 * `data-theme` on <html>). Canvases read their colours from CSS once per
 * layout, so they use this to read them again. Returns an unsubscribe.
 */
export function onThemeChange(onChange: () => void): () => void {
    const observer = new MutationObserver(onChange)
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
    })
    return () => observer.disconnect()
}
