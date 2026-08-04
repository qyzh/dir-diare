import Link from 'next/link'

export default function Footer() {
    const year = new Date().getFullYear()

    return (
        <footer className="text-xs mt-8" role="contentinfo">
            <div className="flex justify-between items-start gap-1">
                <Link href="/" className="text-text-dim hover:text-accent transition-colors">
                    dir-diare &copy;&thinsp;{year}
                </Link>
                <span className="text-text-muted italic">
                    — a mental dump folder
                </span>
            </div>
        </footer>
    )
}
