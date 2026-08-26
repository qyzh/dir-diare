import { NextResponse } from 'next/server'
import { getAllSongs, createSong, Song } from '@/lib/song'
import { checkAuth, createErrorResponse } from '@/lib/api-helpers'
import { revalidatePath, revalidateTag } from 'next/cache'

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
        const body = await request.json()
        const newSong = await createSong(body as Omit<Song, '_id'>)
        revalidateTag('songs', 'default')
        revalidatePath('/m')
        return NextResponse.json(newSong, { status: 201 })
    } catch (error) {
        return createErrorResponse('Failed to create song', error as Error, 500)
    }
}
