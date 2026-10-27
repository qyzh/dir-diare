import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { contentRecord } from '@/lib/content-validation'
import { updateTag, deleteTag } from '@/lib/tags'

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) return authResult.response

    try {
        const { id } = await params
        const body = contentRecord(await readContentBody(request))
        const tag = await updateTag(id, body.name, body.description, body.icon)
        if (!tag)
            return NextResponse.json(
                { error: 'Tag not found' },
                { status: 404 }
            )
        revalidateTag('tags', 'default')
        revalidatePath('/w')
        if (tag.slug) revalidatePath(`/w/tags/${tag.slug}`)
        return NextResponse.json(tag)
    } catch (error) {
        return createErrorResponse('Failed to update tag', error as Error, 500)
    }
}

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) return authResult.response

    try {
        const { id } = await params
        const deleted = await deleteTag(id)
        if (!deleted)
            return NextResponse.json(
                { error: 'Tag not found' },
                { status: 404 }
            )
        revalidateTag('tags', 'default')
        revalidatePath('/w')
        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse('Failed to delete tag', error as Error, 500)
    }
}
