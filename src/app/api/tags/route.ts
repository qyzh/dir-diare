import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { contentRecord } from '@/lib/content-validation'
import { getAllTags, createTag } from '@/lib/tags'

export async function GET() {
    try {
        const tags = await getAllTags()
        return NextResponse.json(tags)
    } catch (error) {
        return createErrorResponse('Failed to fetch tags', error as Error, 500)
    }
}

export async function POST(request: NextRequest) {
    const authResult = await checkAuth()
    if (!authResult.authorized) return authResult.response

    try {
        const body = contentRecord(await readContentBody(request))
        const tag = await createTag(body.name, body.description, body.icon)
        revalidateTag('tags', 'default')
        revalidatePath('/w')
        return NextResponse.json(tag, { status: 201 })
    } catch (error) {
        return createErrorResponse('Failed to create tag', error as Error, 500)
    }
}
