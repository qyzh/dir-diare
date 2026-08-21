import { NextResponse } from 'next/server'
import { getNoteQ, createNoteQ, noteQ } from '@/lib/noteq'
import { checkAuth, createErrorResponse } from '@/lib/api-helpers'
import { revalidatePath, revalidateTag } from 'next/cache'

export async function GET() {
    const notes = await getNoteQ()
    return NextResponse.json(notes)
}

export async function POST(request: Request) {
    const authResult = await checkAuth()
    if (!authResult.authorized) {
        return authResult.response
    }

    try {
        const body = await request.json()
        const newNoteQ = await createNoteQ(body as Omit<noteQ, '_id'>)
        revalidateTag('noteqs', 'default')
        revalidatePath('/n')
        return NextResponse.json(newNoteQ, { status: 201 })
    } catch (error) {
        return createErrorResponse('Failed to create note', error as Error, 500)
    }
}
