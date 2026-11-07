import Link from 'next/link'

import FooterLaunch from '../scenes/footer-launch'

export default function Footer() {
    const year = new Date().getFullYear()

    return (
        <footer className="mt-8 pb-10 text-xs sm:pb-16" role="contentinfo">
            <FooterLaunch />
            <div className="flex items-baseline justify-between gap-3">
                <span className="text-text-dim">
                    <Link
                        href="/"
                        className="pr-1.5 font-serif text-[13px] text-text-main transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
                    >
                        dir<span className="text-accent">—</span>diare
                    </Link>
                    &copy;&thinsp;{year}
                </span>
                <span
                    className="-rotate-1 text-[1.2rem] leading-none text-text-dim"
                    style={{ fontFamily: 'var(--font-reenie-beanie), cursive' }}
                >
                    a mental dump folder
                </span>
            </div>
        </footer>
    )
}
