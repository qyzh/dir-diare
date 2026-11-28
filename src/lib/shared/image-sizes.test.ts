import { expect, it } from 'vitest'
import nextConfig from '../../../next.config.js'
import { IMAGE_WIDTHS, snapImageWidth } from './image-sizes'

it('matches the next.config.js deviceSizes and imageSizes', () => {
    const { deviceSizes, imageSizes } = nextConfig.images as {
        deviceSizes: number[]
        imageSizes: number[]
    }
    const union = [...new Set([...deviceSizes, ...imageSizes])].sort(
        (a, b) => a - b
    )
    expect([...IMAGE_WIDTHS]).toEqual(union)
})

it('snaps up to the next allowed width', () => {
    expect(snapImageWidth(1)).toBe(16)
    expect(snapImageWidth(384)).toBe(384)
    expect(snapImageWidth(385)).toBe(640)
    expect(snapImageWidth(1921)).toBe(2560)
    expect(snapImageWidth(5000)).toBe(2560)
})
