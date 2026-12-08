import Footer from '@/components/shell/footer'
import GalleryClient from './gallery-client'
import type { Metadata } from 'next'
import type { UnsplashPhoto } from '@/types/unsplash'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { PageHeader } from '@/components/shell/page-header'
import { buildPageMetadata } from '@/lib/shared/seo'

const GALLERY_DESCRIPTION = 'Photographs, a visual archive from Unsplash.'

export const metadata: Metadata = buildPageMetadata({
    title: 'Gallery',
    description: GALLERY_DESCRIPTION,
    path: '/g',
    ogSummary: GALLERY_DESCRIPTION,
})

export const revalidate = 3600

const PER_PAGE = 12

async function getFirstPage(): Promise<{
    photos: UnsplashPhoto[]
    hasMore: boolean
}> {
    const accessKey = process.env.UNSPLASH_ACCESS_KEY
    const username = process.env.UNSPLASH_USERNAME

    if (!accessKey || !username) {
        console.warn(
            '[gallery] UNSPLASH_ACCESS_KEY or UNSPLASH_USERNAME not set'
        )
        return { photos: [], hasMore: false }
    }

    const res = await fetch(
        `https://api.unsplash.com/users/${username}/photos?per_page=${PER_PAGE}&page=1&order_by=latest`,
        {
            headers: {
                Authorization: `Client-ID ${accessKey}`,
            },
            next: { revalidate: 3600 },
        }
    )

    if (!res.ok) {
        console.error(
            '[gallery] Unsplash API error:',
            res.status,
            res.statusText
        )
        return { photos: [], hasMore: false }
    }

    const photos: UnsplashPhoto[] = await res.json()
    return { photos, hasMore: photos.length === PER_PAGE }
}

export default async function GalleryPage() {
    const { photos, hasMore } = await getFirstPage()

    return (
        <>
            <main>
                <PageHeader
                    title="Gallery"
                    celestial="cluster"
                    description="Photographs, a visual archive from Unsplash."
                    command="ls ~/g"
                />

                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        {photos.length > 0 ? (
                            <div className="mt-6">
                                <GalleryClient
                                    initialPhotos={photos}
                                    initialHasMore={hasMore}
                                />
                            </div>
                        ) : (
                            <p className="mt-6 text-sm text-text-muted">
                                No photos yet. New photographs appear here once
                                they are on Unsplash.
                            </p>
                        )}
                    </TStaggerLine>
                </TStagger>
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
