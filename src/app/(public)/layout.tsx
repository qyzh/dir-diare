import SiteShell from '@/components/shell/site-shell'

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <>
            <SiteShell />
            <div className="max-w-3xl m-auto p-8">{children}</div>
        </>
    )
}
