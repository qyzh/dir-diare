import { AUTHORIZED_USER } from '@/lib/shared/constants'
import { absoluteUrl, buildOgImageUrl } from '@/lib/shared/seo'
import { JsonLd, PERSON_ID } from './json-ld'

interface PostJsonLdProps {
    post: {
        title: string
        publishedAt: string
        updatedAt?: string
        summary?: string
        slug: string
        author?: string
        tags?: string[]
        content?: string
        image?: string
        liveUrl?: string
        repoUrl?: string
    }
    type: 'art' | 'writing'
}

export default function PostJsonLd({ post, type }: PostJsonLdProps) {
    const path = type === 'art' ? 'l' : 'w'
    const pageUrl = absoluteUrl(`/${path}/${post.slug}`)
    const ogImage = buildOgImageUrl({
        title: post.title,
        summary: post.summary,
    })
    const authorName = post.author || AUTHORIZED_USER
    const authorPerson = {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: authorName,
        url: absoluteUrl('/about'),
    }
    const trimmedContent = post.content?.trim()
    const wordCount = trimmedContent
        ? trimmedContent.split(/\s+/).length
        : undefined
    const common = {
        '@context': 'https://schema.org',
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        ...(post.summary ? { description: post.summary } : {}),
        url: pageUrl,
        author: authorPerson,
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': pageUrl,
        },
        ...(post.tags && post.tags.length > 0 ? { keywords: post.tags } : {}),
        inLanguage: 'en',
    }

    const schema =
        type === 'writing'
            ? {
                  ...common,
                  '@type': 'BlogPosting',
                  headline: post.title,
                  image: ogImage,
                  publisher: {
                      '@type': 'Person',
                      '@id': PERSON_ID,
                      name: AUTHORIZED_USER,
                      url: absoluteUrl('/about'),
                  },
                  ...(wordCount ? { wordCount } : {}),
              }
            : {
                  ...common,
                  '@type': post.repoUrl ? 'SoftwareSourceCode' : 'CreativeWork',
                  name: post.title,
                  headline: post.title,
                  image: post.image
                      ? [absoluteUrl(post.image), ogImage]
                      : ogImage,
                  creator: authorPerson,
                  ...(post.repoUrl ? { codeRepository: post.repoUrl } : {}),
                  ...(post.liveUrl ? { sameAs: post.liveUrl } : {}),
              }

    return <JsonLd data={schema} />
}
