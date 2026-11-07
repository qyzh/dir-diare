import { Readable } from 'stream'
import { NextRequest, NextResponse } from 'next/server'
import {
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
} from '@/lib/server/http/api-helpers'
import {
    openImage,
    parseImageObjectId,
    deleteImage,
} from '@/lib/server/storage/images'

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
        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse(
            'Failed to delete image',
            error as Error,
            500
        )
    }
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
                    'Cache-Control': 'public, max-age=31536000, immutable',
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
