import { revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { checkAuth, createErrorResponse } from '@/lib/server/http/api-helpers'
import {
    IMAGES_CACHE_TAG,
    ImageUploadError,
    acceptImageUpload,
    listImages,
} from '@/lib/server/storage/images'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }
    try {
        const images = await listImages()
        return NextResponse.json({ images })
    } catch (error) {
        return createErrorResponse('Failed to list images', error as Error, 500)
    }
}

export async function POST(request: NextRequest) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const formData = await request.formData()
        const uploaded = await acceptImageUpload(formData.get('file'))
        revalidateTag(IMAGES_CACHE_TAG, { expire: 0 })
        return NextResponse.json(
            { ...uploaded, markdown: `![alt text](${uploaded.url})` },
            { status: 201 }
        )
    } catch (error) {
        if (error instanceof ImageUploadError) {
            return NextResponse.json({ error: error.message }, { status: 400 })
        }
        return createErrorResponse(
            'Failed to upload image',
            error as Error,
            500
        )
    }
}
