import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { createPost, getAllPosts, getAllPublishedPosts } from '@/lib/posts'

export async function GET(request: NextRequest) {
    try {
        // SECURITY: must check status — caller-gated (plan Q1-B, Round2 Q2)
        const authResult = await checkAuth()
        const posts = authResult.authorized
            ? await getAllPosts()
            : await getAllPublishedPosts()
        return NextResponse.json(posts)
    } catch (error) {
        return createErrorResponse('Failed to fetch posts', error as Error, 500)
    }
}

export async function POST(request: NextRequest) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const newPost = await createPost(await readContentBody(request))

        // Purge the post list cache so the new post appears immediately
        revalidateTag('posts', 'default')
        revalidatePath('/w')

        return NextResponse.json(
            { success: true, post: newPost },
            { status: 201 }
        )
    } catch (error) {
        return createErrorResponse('Failed to create post', error as Error, 500)
    }
}
