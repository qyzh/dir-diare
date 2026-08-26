import type { Metadata } from 'next'
import AdminSessionProvider from '@/components/admin-session-provider'
import ToastProvider from './x/_components/ui/Toaster'

export const metadata: Metadata = {
    title: {
        default: 'Admin',
        template: '%s | Admin',
    },
    robots: { index: false, follow: false },
}

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="min-h-screen">
            <AdminSessionProvider>
                <ToastProvider>{children}</ToastProvider>
            </AdminSessionProvider>
        </div>
    )
}
