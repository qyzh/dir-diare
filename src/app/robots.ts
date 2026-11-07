import { SITE_URL } from '@/lib/shared/constants'

export default function robots() {
    return {
        rules: [
            {
                userAgent: '*',
                disallow: ['/x/'],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    }
}
