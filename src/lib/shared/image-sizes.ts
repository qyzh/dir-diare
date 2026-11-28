/**
 * Widths the image loader may request, and the only `w` values the resize
 * route accepts. Must equal next.config.js deviceSizes + imageSizes (a test
 * enforces it).
 */
export const IMAGE_WIDTHS: readonly number[] = [
    16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2560,
]

/** Smallest allowed width that is at least `width` (largest if none). */
export function snapImageWidth(width: number): number {
    return (
        IMAGE_WIDTHS.find((candidate) => candidate >= width) ??
        IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]
    )
}
