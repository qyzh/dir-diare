import sharp from 'sharp'
import { expect, it } from 'vitest'
import {
    ImageUploadError,
    MAX_IMAGE_SIZE_BYTES,
    prepareImageUpload,
} from './image-upload'

const createImage = (width = 128, height = 128) =>
    sharp({
        create: {
            width,
            height,
            channels: 4,
            background: { r: 120, g: 40, b: 200, alpha: 0.5 },
        },
    })

it('rejects empty, oversized, spoofed and unsupported content', async () => {
    for (const buffer of [
        Buffer.alloc(0),
        Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 1),
        Buffer.from('<script>not an image</script>'),
        await createImage().tiff().toBuffer(),
    ]) {
        await expect(
            prepareImageUpload(buffer, 'photo.jpg', 'image/jpeg')
        ).rejects.toBeInstanceOf(ImageUploadError)
    }
    const png = await createImage().png().toBuffer()
    await expect(
        prepareImageUpload(png, 'photo.jpg', 'image/jpeg')
    ).rejects.toThrow('does not match')
})

it('rejects corrupt pixel data even when metadata is readable', async () => {
    const png = await createImage().png().toBuffer()
    const truncated = png.subarray(0, Math.floor(png.length * 0.7))
    expect((await sharp(truncated).metadata()).format).toBe('png')
    await expect(
        prepareImageUpload(truncated, 'photo.png', 'image/png')
    ).rejects.toBeInstanceOf(ImageUploadError)
})

it('rejects excessive dimensions and total decoded pixels', async () => {
    for (const [width, height] of [
        [12001, 1],
        [6500, 6500],
    ]) {
        const png = await createImage(width, height).png().toBuffer()
        await expect(
            prepareImageUpload(png, 'large.png', 'image/png')
        ).rejects.toBeInstanceOf(ImageUploadError)
    }
})

it('stores a smaller WebP for JPEG photos and preserves oriented dimensions', async () => {
    const jpeg = await createImage(320, 160)
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer()
    const result = await prepareImageUpload(jpeg, 'photo.jpeg', 'image/jpeg')
    expect(result.contentType).toBe('image/webp')
    expect(result.filename).toBe('photo.webp')
    expect(result.buffer.length).toBeLessThan(jpeg.length)
    const metadata = await sharp(result.buffer).metadata()
    expect([metadata.width, metadata.height]).toEqual([160, 320])
})

it('preserves PNG pixel values and transparency with lossless WebP', async () => {
    const png = await createImage().png().toBuffer()
    const result = await prepareImageUpload(png, 'art.png', 'image/png')
    expect(result.contentType).toBe('image/webp')
    expect(result.buffer.length).toBeLessThan(png.length)
    expect(await sharp(result.buffer).raw().toBuffer()).toEqual(
        await sharp(png).raw().toBuffer()
    )
})

it('retains existing WebP without another lossy encoding', async () => {
    const webp = await createImage().webp().toBuffer()
    const result = await prepareImageUpload(webp, 'photo.webp', 'image/webp')
    expect(result.buffer).toBe(webp)
    expect(result.contentType).toBe('image/webp')
})

it('preserves hidden RGB values under fully transparent PNG pixels', async () => {
    const pixels = Buffer.alloc(128 * 128 * 4)
    for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = 180
        pixels[i + 1] = 50
        pixels[i + 2] = 90
        pixels[i + 3] = i % 8 === 0 ? 0 : 128
    }
    const png = await sharp(pixels, {
        raw: { width: 128, height: 128, channels: 4 },
    })
        .png()
        .toBuffer()
    const result = await prepareImageUpload(png, 'alpha.png', 'image/png')
    expect(await sharp(result.buffer).raw().toBuffer()).toEqual(pixels)
})

it('rejects APNG rather than silently losing its animation', async () => {
    const png = await createImage().png().toBuffer()
    // APNG's animation-control chunk precedes image data.
    const chunk = Buffer.alloc(20)
    chunk.writeUInt32BE(8, 0)
    chunk.write('acTL', 4)
    chunk.writeUInt32BE(2, 8)
    const apng = Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)])
    await expect(
        prepareImageUpload(apng, 'animation.png', 'image/png')
    ).rejects.toBeInstanceOf(ImageUploadError)
})

it('preserves animation frames and timing in GIF and WebP uploads', async () => {
    const pixels = Buffer.from([
        255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255,
    ])
    for (const format of ['gif', 'webp'] as const) {
        const animated = await sharp(pixels, {
            raw: { width: 2, height: 2, channels: 4, pageHeight: 1 },
        })
            .toFormat(format, { delay: [100, 200], loop: 0 })
            .toBuffer()
        expect(
            (await sharp(animated, { animated: true }).metadata()).pages
        ).toBe(2)
        const result = await prepareImageUpload(
            animated,
            `motion.${format}`,
            `image/${format}`
        )
        expect(result.buffer).toBe(animated)
    }
})

it('keeps the original when quality-85 WebP would be larger', async () => {
    const pixels = Buffer.alloc(256 * 256 * 3)
    for (let i = 0; i < pixels.length; i++)
        pixels[i] = (i * 73 + (i >> 3)) % 256
    const jpeg = await sharp(pixels, {
        raw: { width: 256, height: 256, channels: 3 },
    })
        .jpeg({ quality: 1 })
        .toBuffer()
    const result = await prepareImageUpload(jpeg, 'small.jpg', 'image/jpeg')
    expect(result.buffer).toBe(jpeg)
    expect(result.filename).toBe('small.jpg')
    expect(result.contentType).toBe('image/jpeg')
})

it('reports oriented size and a placeholder under 1KB', async () => {
    const jpeg = await createImage(640, 320)
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer()
    const result = await prepareImageUpload(jpeg, 'photo.jpeg', 'image/jpeg')
    expect([result.width, result.height]).toEqual([320, 640])
    expect(result.blurDataURL).toMatch(/^data:image\/webp;base64,/)
    expect(result.blurDataURL!.length).toBeLessThan(1024)
})

it('reports one frame height for animated images', async () => {
    const frames = await Promise.all(
        [0, 1].map((n) =>
            createImage(40, 20)
                .raw()
                .toBuffer()
                .then((data) => ({ data, n }))
        )
    )
    const gif = await sharp(Buffer.concat(frames.map((f) => f.data)), {
        raw: { width: 40, height: 40, channels: 4, pageHeight: 20 },
    })
        .gif()
        .toBuffer()
    const result = await prepareImageUpload(gif, 'a.gif', 'image/gif')
    expect([result.width, result.height]).toEqual([40, 20])
})
