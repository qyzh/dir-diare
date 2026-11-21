import { Readable } from 'stream'
import type { ObjectId } from 'mongodb'
import { revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import {
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
} from '@/lib/server/http/api-helpers'
import {
    IMAGES_CACHE_TAG,
    openImage,
    parseImageObjectId,
    resizeStoredImage,
    deleteImage,
} from '@/lib/server/storage/images'
import { IMAGE_WIDTHS } from '@/lib/shared/image-sizes'

export const runtime = 'nodejs'

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }
    try {
        const { id } = await params
        const imageId = parseImageObjectId(id)
        if (!imageId) {
            return NextResponse.json(
                { error: 'Invalid image id' },
                { status: 400 }
            )
        }
        const deleted = await deleteImage(imageId)
        if (!deleted) {
            return createNotFoundResponse('Image not found')
        }
        revalidateTag(IMAGES_CACHE_TAG, { expire: 0 })
        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse(
            'Failed to delete image',
            error as Error,
            500
        )
    }
}

const IMMUTABLE = 'public, max-age=31536000, immutable'

async function resizedResponse(imageId: ObjectId, width: number) {
    const resized = await resizeStoredImage(imageId, width)
    if (!resized) return createNotFoundResponse('Image not found')
    return new NextResponse(new Uint8Array(resized.buffer), {
        status: 200,
        headers: {
            'Content-Type': resized.contentType,
            'Content-Length': String(resized.buffer.length),
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': IMMUTABLE,
        },
    })
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const imageId = parseImageObjectId(id)
        if (!imageId) {
            return NextResponse.json(
                { error: 'Invalid image id' },
                { status: 400 }
            )
        }

        const w = request.nextUrl.searchParams.get('w')
        if (w !== null) {
            const width = Number(w)
            if (!IMAGE_WIDTHS.includes(width)) {
                return NextResponse.json(
                    { error: 'Invalid width' },
                    { status: 400 }
                )
            }
            return await resizedResponse(imageId, width)
        }

        const image = await openImage(imageId)
        if (!image) {
            return createNotFoundResponse('Image not found')
        }

        return new NextResponse(
            Readable.toWeb(image.stream) as ReadableStream,
            {
                status: 200,
                headers: {
                    'Content-Type': image.contentType,
                    'X-Content-Type-Options': 'nosniff',
                    'Cache-Control': IMMUTABLE,
                    ...(typeof image.length === 'number'
                        ? { 'Content-Length': String(image.length) }
                        : {}),
                },
            }
        )
    } catch (error) {
        return createErrorResponse('Failed to load image', error as Error, 500)
    }
}
