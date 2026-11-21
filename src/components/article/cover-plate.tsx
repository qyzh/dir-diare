import { getImageMetaForSrc } from '@/lib/server/storage/images'
import { ManagedImage } from '@/components/ui/managed-image'

interface CoverPlateProps {
    src?: string | null
    alt: string
}

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

/**
 * A project's cover, pinned on a sheet of graph paper. The plate is always
 * 2:1 and sits on the paper's grid lines (see `.cover-zone` in global.css).
 * The cover is shown whole on the plate's dark mat, never cropped, so a logo
 * or a banner keeps its edges. Renders nothing without a cover.
 */
export async function CoverPlate({ src, alt }: CoverPlateProps) {
    if (!src) return null
    const meta = await getImageMetaForSrc(src)

    return (
        <div className="cover-zone">
            <div className="cover-stage">
                <span aria-hidden className="cover-sheet" />
                <figure className="cover-plate">
                    <div className="absolute inset-0 overflow-hidden">
                        <ManagedImage
                            src={src}
                            blurDataURL={meta?.blurDataURL}
                            style={{ objectFit: 'contain' }}
                            alt={alt}
                            fill
                            priority
                            sizes="(min-width: 768px) 704px, calc(100vw - 64px)"
                            className="cover-plate-img object-contain"
                        />
                    </div>
                    {CORNERS.map((corner) => (
                        <i
                            key={corner}
                            aria-hidden
                            data-corner={corner}
                            className="cover-plate-cross"
                        />
                    ))}
                </figure>
            </div>
        </div>
    )
}
