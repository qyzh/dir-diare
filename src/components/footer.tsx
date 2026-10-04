import Link from 'next/link'

const columns = 112
const rows = 48
const center = (columns - 1) / 2

// Fixed coordinates keep the server-rendered sky identical on every render.
function grain(x: number, y: number, seed = 0) {
    return ((x * 73 + y * 137 + x * y * 19 + seed * 53) % 101) / 100
}

function drawLaunch(layer: 'sky' | 'terrain' | 'exhaust', frame = 0) {
    return Array.from({ length: rows }, (_, y) =>
        Array.from({ length: columns }, (_, x) => {
            const dx = x - center
            const noise = grain(x, y, frame)

            if (layer === 'sky') {
                const radius = Math.hypot(dx * 0.55, y - 19)
                if (y < 37 && radius > 6 && radius < 37) {
                    if (Math.abs((radius % 2.8) - 1.4) < 0.13) {
                        return Math.abs(y - 19) < Math.abs(dx) * 0.3 ? ':' : '.'
                    }
                }
                return y < 36 && radius > 7 && noise > 0.94
                    ? noise > 0.98
                        ? '+'
                        : '.'
                    : ' '
            }

            if (layer === 'terrain') {
                const horizon =
                    37 + Math.sin(x * 0.19) + Math.sin(x * 0.43) * 0.6
                if (y < horizon) return ' '
                if (y < horizon + 1) return '~'
                const depth = y - 36
                const perspective = Math.abs(dx) / depth
                if (Math.abs((perspective % 2.8) - 1.4) < 0.1) {
                    return dx < 0 ? '/' : '\\'
                }
                return noise > 0.76 ? (noise > 0.9 ? '~' : '.') : ' '
            }

            const depth = y - 22
            if (depth >= 0 && y < 37 && Math.abs(dx) < 0.8 + depth * 0.27) {
                return Math.abs(dx) < 0.8 ? '|' : noise > 0.45 ? '#' : ':'
            }

            const cloud = Math.min(
                Math.hypot((dx - 7) * 0.5, (y - 35) * 1.1),
                Math.hypot((dx + 8) * 0.5, (y - 35) * 1.1),
                Math.hypot((dx - 17) * 0.55, (y - 37) * 1.3),
                Math.hypot((dx + 19) * 0.55, (y - 37) * 1.3)
            )
            if (cloud < 4.5 && y < 40) {
                return ' .:*#'[
                    Math.min(4, Math.floor((1 - cloud / 6) * 4 + noise))
                ]
            }
            return ' '
        }).join('')
    ).join('\n')
}

const sky = drawLaunch('sky')
const terrain = drawLaunch('terrain')
const exhaust = [drawLaunch('exhaust'), drawLaunch('exhaust', 1)]
const rocket = [
    '   ^   ',
    '  / \\  ',
    '  | |  ',
    '  |o|  ',
    '  | |  ',
    '  | |  ',
    ' /| |\\ ',
    ' ||_|| ',
    '  /V\\  ',
].join('\n')

function FooterLaunch() {
    return (
        <div className="footer-launch">
            <div className="footer-launch-scene" aria-hidden="true">
                <pre className="footer-launch-sky">{sky}</pre>
                <pre className="footer-launch-terrain">{terrain}</pre>
                {exhaust.map((frame, index) => (
                    <pre
                        key={index}
                        className={`footer-launch-exhaust footer-launch-exhaust-${index}`}
                    >
                        {frame}
                    </pre>
                ))}
                <pre className="footer-launch-rocket">{rocket}</pre>
            </div>
        </div>
    )
}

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
