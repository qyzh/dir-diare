import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    createPost,
    getAllPosts,
    getAllPublishedPosts,
} from '@/lib/posts'
import { checkAuth, createErrorResponse } from '@/lib/api-helpers'
import { AUTHORIZED_USER } from '@/lib/constants'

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
        const body = await request.json()

        // Simple validation
        if (!body.title || !body.content) {
            return NextResponse.json(
                { error: 'Title and content are required fields' },
                { status: 400 }
            )
        }

        const slug = body.slug || body.title.toLowerCase().replace(/\s+/g, '-')

        // Create a new post
        const newPost = await createPost({
            title: body.title,
            slug: slug,
            content: body.content,
            summary: body.summary || '',
            publishedAt: body.publishedAt || new Date().toISOString(),
            tags: body.tags || [],
            author: AUTHORIZED_USER,
            status: body.status || 'draft',
            ...(body.citation ? { citation: body.citation } : {}),
        })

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
