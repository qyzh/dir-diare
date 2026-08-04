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
        <header id="flex-header" className="flex flex-col items-start justify-start gap-1">
            <Link href="/" className="text-2xl  mb-4 text-neutral-200 hover:text-accent transition-colors duration-200">
          <h1 className='tracking-wider'>
          dir-diare
          </h1>
            </Link>
            <nav className="flex gap-2 text-sm mb-6">
                {NAV_LINKS.map((link) => (
                    <Link key={link.href} href={link.href} className="text-neutral-400 hover:text-accent transition-colors duration-200">
                        [{link.label}]
                    </Link>
                ))}
            </nav>
        </header>
    )
}
