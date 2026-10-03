import Link from 'next/link'
import Footer from '@/components/footer'
import GalleryClient from './gallery-client'
import type { Metadata } from 'next'
import type { UnsplashPhoto } from '@/types/unsplash'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'Gallery',
    description: 'Photographs, a visual archive from Unsplash.',
    alternates: { canonical: '/g' },
}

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
        <main>
            <div className="mb-8">
                <TStagger delay={80}>
                    <TStaggerLine
                        index={1}
                        className="font-serif text-3xl text-text-main mb-1"
                    >
                        <span className="inline-flex items-center gap-3">
                            <span>Gallery</span>
                            <Image
                                src="/images/dirframe.png"
                                alt=""
                                width={46}
                                height={35}
                                className="h-10 w-10 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                                aria-hidden
                            />
                        </span>
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-text-muted font-normal"
                    >
                        Photographs, a visual archive from Unsplash.
                    </TStaggerLine>
                </TStagger>
            </div>

            <TStagger delay={160}>
                <TStaggerLine index={1} className="block">
                    {photos.length > 0 ? (
                        <GalleryClient
                            initialPhotos={photos}
                            initialHasMore={hasMore}
                        />
                    ) : (
                        <div className="my-10 p-8 border border-line bg-bg-card">
                            <p className="text-sm text-text-muted">
                                No photos yet. Check back later, or set up
                                your{' '}
                            </p>
                        </div>
                    )}
                </TStaggerLine>
            </TStagger>

            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
