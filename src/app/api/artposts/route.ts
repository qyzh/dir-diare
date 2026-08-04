import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { getAllArtPosts, createArtPost, ArtPost } from '@/lib/artpost'
import { checkAuth, createErrorResponse } from '@/lib/api-helpers'
import { AUTHORIZED_USER } from '@/lib/constants'

export async function GET() {
    const posts = await getAllArtPosts()
    return NextResponse.json(posts)
}

export async function POST(request: Request) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const body = await request.json()
        const newArtPost = await createArtPost({
            ...body,
            author: AUTHORIZED_USER,
        } as Omit<ArtPost, '_id'>)

        // Purge the art post list cache so the new post appears immediately
        revalidateTag('artposts', 'default')
        revalidatePath('/l')

        return NextResponse.json(newArtPost, { status: 201 })
    } catch (error) {
        return createErrorResponse(
            'Failed to create art post',
            error as Error,
            500
        )
    }
}
