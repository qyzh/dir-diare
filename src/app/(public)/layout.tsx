import SiteShell from '@/components/shell/site-shell'

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <>
            <SiteShell />
            <div className="m-auto max-w-(--page-max) px-(--page-gutter) py-(--page-block)">
                {children}
            </div>
        </>
    )
}
