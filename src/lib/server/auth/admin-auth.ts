import 'server-only'

import { getServerSession, type Session } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from './auth'
import type { Viewer } from '../http/content-kind'

/**
 * Single source of truth for the admin allowlist check.
 * Compares the immutable GitHub numeric id on the session against
 * ADMIN_GITHUB_ID. Fail-closed: missing/empty allowlist denies all.
 *
 * Server-only: defaults to the server env. Client callers (AdminShell)
 * pass their public mirror explicitly instead of importing this module,
 * so server code (authOptions, redirect) never enters the client bundle.
 */
export function isAdminSession(
    session: Session | null | undefined,
    adminId: string | undefined = process.env.ADMIN_GITHUB_ID
): boolean {
    return !!adminId && !!session && session.user?.githubId === adminId
}

/** Who is reading the current request. Server-only. */
export async function getViewer(): Promise<Viewer> {
    return { isAdmin: isAdminSession(await getServerSession(authOptions)) }
}

/**
 * Server-component guard: no session → sign-in, wrong user → /unauthorized.
 * redirect() throws internally by design — do not wrap in try/catch.
 */
export async function requireAdminSession(
    callbackUrl = '/x'
): Promise<Session> {
    const session = await getServerSession(authOptions)
    if (!session) {
        redirect(`/api/auth/signin?callbackUrl=${callbackUrl}`)
    }
    if (!isAdminSession(session)) {
        redirect('/unauthorized')
    }
    return session
}
