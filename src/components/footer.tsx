import Link from 'next/link'

function PlayerShip() {
    return (
        <svg
            width="28"
            height="20"
            viewBox="0 0 28 20"
            fill="none"
            aria-hidden="true"
        >
            <path d="M4 10 L20 2 L20 18 Z" fill="#c4aa7e" />
            <rect x="12" y="8" width="4" height="4" fill="#1e1e1e" />
            <path
                d="M4 10 L0 7 L0 13 Z"
                fill="#d9a84e"
                className="footer-flame"
            />
        </svg>
    )
}

function EnemyShip({ tone = '#868686' }: { tone?: string }) {
    return (
        <svg
            width="22"
            height="16"
            viewBox="0 0 22 16"
            fill="none"
            aria-hidden="true"
        >
            <path d="M18 8 L4 1 L4 15 Z" fill={tone} />
            <rect x="7" y="6" width="3" height="4" fill="#1e1e1e" />
        </svg>
    )
}

function FooterGame() {
    return (
        <div
            aria-hidden="true"
            className="relative mb-3 h-16 overflow-hidden border-y border-line/60"
        >
            <div className="footer-shake absolute inset-0">
                <div className="footer-stars-far absolute inset-0" />
                <div className="footer-stars-near absolute inset-0" />

                <div className="footer-ship absolute left-2 top-1/2">
                    <PlayerShip />
                    <span className="footer-muzzle absolute left-[18px] top-1/2 h-1 w-1.5 -translate-y-1/2 rounded-full bg-accent" />
                </div>

                <div
                    className="footer-lane absolute left-0 right-0 top-[10px] h-5"
                    style={{
                        animationDelay: '0s',
                        animationDuration: '3.8s',
                    }}
                >
                    <span
                        className="footer-bullet absolute left-11 top-1/2 h-[2px] w-6 -translate-y-1/2 rounded-full bg-accent"
                        style={{ animationDelay: '0s' }}
                    />
                    <div
                        className="footer-victim absolute right-24 top-1/2 -translate-y-1/2 text-text-dim"
                        style={{ animationDelay: '0s' }}
                    >
                        <div
                            className="footer-enemy"
                            style={{
                                animationDelay: '0s',
                                animationDuration: '3.2s',
                            }}
                        >
                            <EnemyShip />
                        </div>
                    </div>
                    <span
                        className="footer-boom absolute right-[103px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-warning"
                        style={{ animationDelay: '0s' }}
                    />
                    <span
                        className="footer-boom-ring absolute right-[100px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-warning/80"
                        style={{ animationDelay: '0s' }}
                    />
                </div>

                <div
                    className="footer-lane absolute left-0 right-0 top-1/2 h-5 -translate-y-1/2"
                    style={{
                        animationDelay: '-1.5s',
                        animationDuration: '4.6s',
                    }}
                >
                    <span
                        className="footer-bullet absolute left-11 top-1/2 h-[2px] w-5 -translate-y-1/2 rounded-full bg-accent/80"
                        style={{ animationDelay: '0.6s' }}
                    />
                    <div
                        className="footer-victim absolute right-10 top-1/2 -translate-y-1/2"
                        style={{ animationDelay: '-1.8s' }}
                    >
                        <div
                            className="footer-enemy"
                            style={{
                                animationDelay: '0.9s',
                                animationDuration: '4.1s',
                            }}
                        >
                            <EnemyShip tone="#c97070" />
                        </div>
                    </div>
                    <span
                        className="footer-boom absolute right-[47px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-warning"
                        style={{ animationDelay: '-1.8s' }}
                    />
                    <span
                        className="footer-boom-ring absolute right-[44px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-warning/80"
                        style={{ animationDelay: '-1.8s' }}
                    />
                </div>

                <div
                    className="footer-lane absolute bottom-[10px] left-0 right-0 h-5"
                    style={{
                        animationDelay: '-3s',
                        animationDuration: '5.4s',
                    }}
                >
                    <span
                        className="footer-bullet absolute left-11 top-1/2 h-[2px] w-6 -translate-y-1/2 rounded-full bg-accent/70"
                        style={{ animationDelay: '1.2s' }}
                    />
                    <div
                        className="footer-victim absolute right-28 top-1/2 -translate-y-1/2 text-text-dim"
                        style={{ animationDelay: '-3.6s' }}
                    >
                        <div
                            className="footer-enemy"
                            style={{
                                animationDelay: '1.7s',
                                animationDuration: '5s',
                            }}
                        >
                            <EnemyShip />
                        </div>
                    </div>
                    <span
                        className="footer-boom absolute right-[119px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-warning"
                        style={{ animationDelay: '-3.6s' }}
                    />
                    <span
                        className="footer-boom-ring absolute right-[116px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-warning/80"
                        style={{ animationDelay: '-3.6s' }}
                    />
                </div>
            </div>
        </div>
    )
}

export default function Footer() {
    const year = new Date().getFullYear()

    return (
        <footer className="text-xs mt-8" role="contentinfo">
            <FooterGame />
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
