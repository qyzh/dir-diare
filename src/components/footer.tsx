import Link from 'next/link'

export default function Footer() {
    const year = new Date().getFullYear()

    return (
        <footer className="text-xs mt-8" role="contentinfo">
            <div className="flex justify-between items-start gap-1">
                <span className="text-text-dim">
                    <Link
                        href="/"
                        className="pr-1 hover:text-accent transition-colors"
                    >
                        dir-diare
                    </Link>
                    &copy;&thinsp;{year}
                </span>
                <span className="text-text-muted animate-pulse italic">
                    — a mental dump folder
                </span>
            </div>
        </footer>
    )
}
