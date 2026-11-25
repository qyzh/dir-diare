import { describe, expect, it } from 'vitest'
import { DEFAULT_DESCRIPTION, SITE_NAME } from '@/lib/shared/seo'
import manifest from './manifest'

describe('manifest', () => {
    it('exposes app metadata and icon entries', () => {
        const result = manifest()
        expect(result).toEqual({
            name: SITE_NAME,
            short_name: SITE_NAME,
            description: DEFAULT_DESCRIPTION,
            start_url: '/',
            display: 'standalone',
            background_color: '#151515',
            theme_color: '#151515',
            icons: [
                {
                    src: '/icon.png',
                    sizes: '32x32',
                    type: 'image/png',
                },
                {
                    src: '/apple-icon.png',
                    sizes: '180x180',
                    type: 'image/png',
                },
            ],
        })
    })
})
