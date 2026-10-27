import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { getAllSongs, createSong } from '@/lib/song'

export async function GET() {
    const songs = await getAllSongs()
    return NextResponse.json(songs)
}

export async function POST(request: Request) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const body = await readContentBody(request)
        const newSong = await createSong(body)
        revalidateTag('songs', 'default')
        revalidatePath('/m')
        return NextResponse.json(newSong, { status: 201 })
    } catch (error) {
        return createErrorResponse('Failed to create song', error as Error, 500)
    }
}
