import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import {
    readContentBody,
    checkAuth,
    createErrorResponse,
} from '@/lib/api-helpers'
import { getNoteQ, createNoteQ } from '@/lib/noteq'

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
        const body = await readContentBody(request)
        const newNoteQ = await createNoteQ(body)
        revalidateTag('noteqs', 'default')
        revalidatePath('/n')
        return NextResponse.json(newNoteQ, { status: 201 })
    } catch (error) {
        return createErrorResponse('Failed to create note', error as Error, 500)
    }
}
