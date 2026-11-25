import { AUTHORIZED_USER, SITE_URL } from '@/lib/shared/constants'
import {
    absoluteUrl,
    DEFAULT_DESCRIPTION,
    serializeJsonLd,
    SITE_NAME,
} from '@/lib/shared/seo'

export const PERSON_ID = `${SITE_URL}/about#person`

export function JsonLd({ data }: { data: Record<string, unknown> }) {
    return (
        <script
            type="application/ld+json"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
        />
    )
}

export function BreadcrumbJsonLd({
    items,
}: {
    items: { name: string; path: string }[]
}) {
    if (items.length === 0) return null

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.name,
            item: absoluteUrl(item.path),
        })),
    }

    return <JsonLd data={schema} />
}

export function WebsiteJsonLd() {
    const schema = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: SITE_NAME,
                description: DEFAULT_DESCRIPTION,
                inLanguage: 'en',
                author: { '@id': PERSON_ID },
            },
            {
                '@type': 'Person',
                '@id': PERSON_ID,
                name: AUTHORIZED_USER,
                url: absoluteUrl('/about'),
            },
        ],
    }

    return <JsonLd data={schema} />
}

export function AboutJsonLd({ description }: { description: string }) {
    const aboutUrl = absoluteUrl('/about')
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: aboutUrl,
        name: `About | ${SITE_NAME}`,
        description,
        inLanguage: 'en',
        mainEntity: {
            '@type': 'Person',
            '@id': PERSON_ID,
            name: AUTHORIZED_USER,
            url: aboutUrl,
            description,
        },
    }

    return <JsonLd data={schema} />
}
