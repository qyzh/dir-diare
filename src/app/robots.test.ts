import { describe, expect, it } from 'vitest'
import { SITE_URL } from '@/lib/shared/constants'
import robots from './robots'

describe('robots', () => {
    it('allows uploaded images while blocking admin, unauthorized, and JSON API routes', () => {
        const result = robots()
        const rules = Array.isArray(result.rules)
            ? result.rules
            : [result.rules]

        expect(rules[0]).toEqual({
            userAgent: '*',
            allow: ['/api/images/'],
            disallow: ['/x/', '/unauthorized', '/api/'],
        })
        expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
    })
})
