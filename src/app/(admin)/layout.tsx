import type { Metadata } from 'next'
import { requireAdminSession } from '@/lib/server/auth/admin-auth'
import AdminSessionProvider from '@/app/(admin)/x/_components/shell/AdminSessionProvider'
import ToastProvider from './x/_components/ui/Toaster'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: {
        default: 'Admin',
        template: '%s | Admin',
    },
    robots: { index: false, follow: false },
}

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // Server guard: no admin HTML/JS ships to non-admin users.
    // AdminShell keeps its client check as fallback for expired sessions.
    await requireAdminSession()

    return (
        <div className="min-h-screen">
            <AdminSessionProvider>
                <ToastProvider>{children}</ToastProvider>
            </AdminSessionProvider>
        </div>
    )
}
