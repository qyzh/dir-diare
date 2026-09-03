import { NextResponse, type NextRequest } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    getArtPostBySlug,
    updateArtPost,
    deleteArtPost,
    ArtPost,
} from '@/lib/artpost'
import {
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
} from '@/lib/api-helpers'
import { AUTHORIZED_USER } from '@/lib/constants'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params
        const post = await getArtPostBySlug(slug)

        if (!post) {
            return createNotFoundResponse('Art Post not found')
        }

        return NextResponse.json(post)
    } catch (error) {
        return createErrorResponse(
            'Failed to fetch art post',
            error as Error,
            500
        )
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const { slug } = await params
        const body = await request.json()
        const updatedArtPost = await updateArtPost(slug, {
            ...body,
            author: AUTHORIZED_USER,
        } as Partial<ArtPost>)

        if (!updatedArtPost) {
            return createNotFoundResponse('Art Post not found')
        }

        // Purge the list and the specific art post detail page
        revalidateTag('artposts', 'default')
        revalidatePath(`/l/${slug}`)

        return NextResponse.json(updatedArtPost)
    } catch (error) {
        return createErrorResponse(
            'Failed to update art post',
            error as Error,
            500
        )
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const { slug } = await params
        const deleted = await deleteArtPost(slug)

        if (!deleted) {
            return createNotFoundResponse('Art Post not found')
        }

        // Purge the list and the now-deleted art post's cached page
        revalidateTag('artposts', 'default')
        revalidatePath(`/l/${slug}`)

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse(
            'Failed to delete art post',
            error as Error,
            500
        )
    }
}
