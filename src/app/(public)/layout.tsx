import SiteShell from '@/components/site-shell'

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="max-w-3xl m-auto p-8">
            <SiteShell />
            {children}
        </div>
    )
}
