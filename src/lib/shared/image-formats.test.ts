import { expect, it } from 'vitest'
import { imageUrl, normalizeImageContentType } from './image-formats'

it('serves an Uploaded image from one URL', () => {
    expect(imageUrl('abc')).toBe('/api/images/abc')
})

it.each([
    ['image/jpg', 'x', 'image/jpeg'],
    [' IMAGE/PNG ', 'x.gif', 'image/png'],
    ['', 'photo.JPG', 'image/jpeg'],
    ['', 'clip.gif', 'image/gif'],
    ['image/svg+xml', 'x.svg', null],
    ['', 'notes.txt', null],
    ['', 'no-extension', null],
])('normalizes %j / %j to %j', (type, name, expected) => {
    expect(normalizeImageContentType(type, name)).toBe(expected)
})
