import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { getAllArtPosts, createArtPost } from '@/lib/artpost'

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
        const newArtPost = await createArtPost(await readContentBody(request))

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
