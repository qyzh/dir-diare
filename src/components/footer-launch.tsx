'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'

const columns = 100
const rows = 42
const center = (columns - 1) / 2

// Deterministic texture keeps the server and client character grids identical.
function grain(x: number, y: number) {
    return ((x * 73 + y * 137 + x * y * 19) % 101) / 100
}

function drawScene(layer: 'sky' | 'ground' | 'smoke') {
    return Array.from({ length: rows }, (_, y) =>
        Array.from({ length: columns }, (_, x) => {
            const dx = x - center
            const noise = grain(x, y)
            if (layer === 'sky') {
                const moon = Math.hypot((x - 77) * 0.52, y - 10)
                if (moon < 5.5) {
                    if (moon > 4.8) return ':'
                    return ' .:+#'[Math.floor(noise * 4)]
                }
                if (y > 30) return ' '
                return noise > 0.97 ? '+' : noise > 0.91 ? '.' : ' '
            }
            if (layer === 'ground') {
                const horizon = 32 + Math.sin(x * 0.13) * 2
                // A small gantry and a level platform anchor the launch site.
                if (x >= 33 && x <= 37 && y >= 20 && y < 34) {
                    if (x === 33 || x === 37) return '|'
                    return y % 3 === 0 ? '=' : (x + y) % 3 === 0 ? '/' : ' '
                }
                if (y === 33 && Math.abs(dx) < 14) return '='
                if (y < horizon) return ' '
                if (y < horizon + 1) return '_'
                const crater = Math.hypot((x - 79) * 0.3, (y - 37) * 1.4)
                if (crater > 2 && crater < 3) return '~'
                return '  .,:;'[Math.floor(noise * 5.99)]
            }
            const cloud = Math.min(
                Math.hypot((dx - 10) * 0.45, (y - 33) * 1.1),
                Math.hypot((dx + 10) * 0.45, (y - 33) * 1.1),
                Math.hypot(dx * 0.35, (y - 35) * 1.2)
            )
            return cloud < 4.5
                ? ' .:*#'[Math.min(4, Math.floor((1 - cloud / 5) * 3 + noise))]
                : ' '
        }).join('')
    ).join('\n')
}

const sky = drawScene('sky')
const ground = drawScene('ground')
const smoke = drawScene('smoke')
const rocket = String.raw`      /\
     /##\
    /####\
    |++++|
    |/--\|
    ||()||
    |\--/|
    |####|
    |#::#|
    |#::#|
   /|####|\
  /#|####|#\
 /##|####|##\
 |__|/\/\|__|
     ====     `
const flame = String.raw`     \::/
     |##|
     :##:
      ##
      ::
      \/`

type Phase = 'ready' | 3 | 2 | 1 | 'flight' | 'complete'

export default function FooterLaunch() {
    const [phase, setPhase] = useState<Phase>('ready')
    const launchRef = useRef<HTMLDivElement>(null)
    const skyRef = useRef<HTMLPreElement>(null)
    const counting = typeof phase === 'number'
    const status = counting
        ? `T − 0${phase} / ignition sequence`
        : phase === 'flight'
          ? 'Liftoff. A little closer to the stars.'
          : phase === 'complete'
            ? 'Out there, somewhere. Safe travels.'
            : 'All quiet on the launchpad.'

    useEffect(() => {
        const element = launchRef.current
        if (!element) return
        if (typeof IntersectionObserver === 'undefined') {
            setPhase(3)
            return
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setPhase((current) => (current === 'ready' ? 3 : current))
                    observer.disconnect()
                }
            },
            { threshold: 0.35 }
        )
        observer.observe(element)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (phase === 'ready' || phase === 'complete') return
        const timer = window.setTimeout(
            () =>
                setPhase(
                    phase === 'flight'
                        ? 'complete'
                        : phase === 1
                          ? 'flight'
                          : ((phase - 1) as 1 | 2)
                ),
            phase === 'flight' ? 2800 : 1000
        )
        return () => window.clearTimeout(timer)
    }, [phase])

    function moveSky(event: PointerEvent<HTMLDivElement>) {
        if (
            !skyRef.current ||
            !window.matchMedia(
                '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
            ).matches
        ) {
            return
        }
        const bounds = event.currentTarget.getBoundingClientRect()
        const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 8
        const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 6
        skyRef.current.style.transform = `translate(${x}px, ${y}px)`
    }

    return (
        <div
            ref={launchRef}
            className="footer-launch"
            data-phase={counting ? 'countdown' : phase}
        >
            <div className="footer-launch-heading">
                <span>One more small adventure.</span>
                <span aria-hidden="true">[ earth → elsewhere ]</span>
            </div>
            <div
                className="footer-launch-scene"
                aria-hidden="true"
                onPointerMove={moveSky}
                onPointerLeave={() => {
                    if (skyRef.current) skyRef.current.style.transform = ''
                }}
            >
                <pre ref={skyRef} className="footer-launch-sky">
                    {sky}
                </pre>
                <pre className="footer-launch-ground">{ground}</pre>
                <pre className="footer-launch-smoke">{smoke}</pre>
                <div className="footer-launch-vehicle">
                    <pre className="footer-launch-rocket">{rocket}</pre>
                    <pre className="footer-launch-flame">{flame}</pre>
                </div>
                <span className="footer-launch-coordinate">
                    the quiet side of the moon
                </span>
                <span className="footer-launch-signal">
                    {phase === 'complete' ? '[ signal received + ]' : '[ + ]'}
                </span>
            </div>
            <div className="footer-launch-status">
                <p>
                    <span
                        className="footer-launch-status-dot"
                        aria-hidden="true"
                    >
                        ●
                    </span>
                    {status}
                </p>
            </div>
        </div>
    )
}
