import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
    createNotFoundResponse,
} from '@/lib/api-helpers'
import { getSongById, updateSong, deleteSong } from '@/lib/song'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const song = await getSongById(id)

        if (!song) {
            return createNotFoundResponse('Song not found')
        }

        return NextResponse.json(song)
    } catch (error) {
        return createErrorResponse('Failed to fetch song', error as Error, 500)
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const { id } = await params
        const body = await readContentBody(request)
        const updated = await updateSong(id, body)

        if (!updated) {
            return createNotFoundResponse('Song not found')
        }

        revalidateTag('songs', 'default')
        revalidatePath('/m')
        return NextResponse.json(updated)
    } catch (error) {
        return createErrorResponse('Failed to update song', error as Error, 500)
    }
}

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
        const deleted = await deleteSong(id)

        if (!deleted) {
            return createNotFoundResponse('Song not found')
        }

        revalidateTag('songs', 'default')
        revalidatePath('/m')
        return new NextResponse(null, { status: 204 })
    } catch (error) {
        return createErrorResponse('Failed to delete song', error as Error, 500)
    }
}
