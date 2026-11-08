import 'server-only'

import { NextResponse } from 'next/server'
import { getServerSession, type Session } from 'next-auth'
import { authOptions } from '../auth/auth'
import { isAdminSession } from '../auth/admin-auth'
import {
    ContentConflictError,
    ContentValidationError,
} from '../../shared/content-validation'

export async function readContentBody(request: Request): Promise<unknown> {
    try {
        return await request.json()
    } catch {
        throw new ContentValidationError('Request body must contain valid JSON')
    }
}

/**
 * Check if the current user is authorized
 * @returns {{ authorized: false, response: NextResponse } | { authorized: true, session: Session }}
 * A discriminated union - when authorized is false, response property is present; when true, session property is present
 */
export async function checkAuth(): Promise<
    | { authorized: false; response: Response }
    | { authorized: true; session: Session }
> {
    const session = await getServerSession(authOptions)

    // Fail-closed via isAdminSession: missing/empty env denies all writes.
    if (!isAdminSession(session)) {
        return {
            authorized: false,
            response: NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            ),
        }
    }

    return { authorized: true, session: session as Session }
}

/**
 * Create a standardized error response
 */
export function createErrorResponse(
    message: string,
    error?: Error,
    status: number = 500
) {
    if (error instanceof ContentValidationError)
        return NextResponse.json({ error: error.message }, { status: 400 })
    if (error instanceof ContentConflictError)
        return NextResponse.json({ error: error.message }, { status: 409 })
    console.error(message, error)
    // Do not return internal error.message/stack to the client — it can leak
    // host, connection and path details. Logs (above) capture them server-side.
    return new NextResponse(
        JSON.stringify({
            error: message,
        }),
        {
            status,
            headers: { 'Content-Type': 'application/json' },
        }
    )
}

/**
 * Create a not found response
 */
export function createNotFoundResponse(message: string = 'Not found') {
    return NextResponse.json({ error: message }, { status: 404 })
}
