import SiteShell from '@/components/shell/site-shell'

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <>
            <SiteShell />
            <div className="public-shell m-auto min-h-svh max-w-(--page-max) px-(--page-gutter) py-(--page-block)">
                {children}
            </div>
        </>
    )
}
