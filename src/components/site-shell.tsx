import Link from 'next/link'

const NAV_LINKS = [
    { label: 'Journal', href: '/w' },
    { label: 'Quotes', href: '/n' },
    { label: 'Projects', href: '/l' },
    { label: 'Gallery', href: '/g' },
    { label: 'About', href: '/about' },
]

const SECTION_LABELS: Record<string, string> = {
    '/w': 'Journal',
    '/n': 'Quotes',
    '/l': 'Projects',
    '/g': 'Gallery',
    '/about': 'About',
}


export default function SiteShell() {

    return (
        <header id="flex-header" className="flex flex-col items-start justify-start gap-1 py-4">
            <Link href="/" className="text-2xl mb-3 sm:mb-4 text-neutral-200 hover:text-accent transition-colors duration-200">
          <h1 className='tracking-wider text-xl sm:text-2xl'>
          dir-diare
          </h1>
            </Link>
            <nav className="flex gap-1.5 sm:gap-2 text-xs sm:text-sm overflow-x-auto pb-2">
                {NAV_LINKS.map((link) => (
                    <Link key={link.href} href={link.href} className="text-neutral-400 hover:text-accent transition-colors duration-200 whitespace-nowrap">
                        [{link.label}]
                    </Link>
                ))}
            </nav>
        </header>
    )
}
