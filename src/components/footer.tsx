import Link from 'next/link'

import FooterLaunch from './footer-launch'

export default function Footer() {
    const year = new Date().getFullYear()

    return (
        <footer className="text-xs mt-8" role="contentinfo">
            <FooterLaunch />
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
                <span className="text-text-muted italic">
                    — a mental dump folder
                </span>
            </div>
        </footer>
    )
}
