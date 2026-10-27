import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
} from '@/lib/api-helpers'
import { deletePost, getPostBySlug, updatePost } from '@/lib/posts'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params
        const post = await getPostBySlug(slug)
        if (!post) {
            return createNotFoundResponse('Post not found')
        }
        // SECURITY: must check status — caller-gated (plan Q1-B)
        if (post.status !== 'published') {
            const authResult = await checkAuth()
            if (!authResult.authorized) {
                return createNotFoundResponse('Post not found')
            }
        }
        return NextResponse.json(post)
    } catch (error) {
        return createErrorResponse('Failed to fetch post', error as Error, 500)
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
        const updatedPost = await updatePost(
            slug,
            await readContentBody(request)
        )

        if (!updatedPost) {
            return createNotFoundResponse('Post not found')
        }

        // Purge the list and the specific post detail page
        revalidateTag('posts', 'default')
        revalidatePath(`/w/${slug}`)

        return NextResponse.json({ success: true, post: updatedPost })
    } catch (error) {
        return createErrorResponse('Failed to update post', error as Error, 500)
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
        const deleted = await deletePost(slug)

        if (!deleted) {
            return createNotFoundResponse('Post not found')
        }

        // Purge the list and the now-deleted post's cached page
        revalidateTag('posts', 'default')
        revalidatePath(`/w/${slug}`)

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse('Failed to delete post', error as Error, 500)
    }
}
