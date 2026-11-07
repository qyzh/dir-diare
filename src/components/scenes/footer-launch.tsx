'use client'

import { useEffect, useRef, useState } from 'react'

import {
    createLaunchScene,
    FLIGHT_MS,
    type LaunchScene,
} from '../../lib/canvas/launch-scene'

type Phase = 'ready' | 3 | 2 | 1 | 'flight' | 'complete'

/**
 * The launchpad at the foot of every page. It counts down and launches by
 * itself the first time it comes into view (never again on re-entry). After
 * that, a fresh rocket waits on the pad: clicking it, or the "launch
 * another" button, launches again. The drawing lives in `launch-scene.ts`.
 */
export default function FooterLaunch() {
    const [phase, setPhase] = useState<Phase>('ready')
    const [launched, setLaunched] = useState(false)
    const padRef = useRef<HTMLSpanElement>(null)
    const sceneRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const drawing = useRef<LaunchScene | null>(null)
    const counting = typeof phase === 'number'
    const status = counting
        ? `T − 0${phase} / ignition sequence`
        : phase === 'flight'
          ? 'Liftoff. A little closer to the stars.'
          : phase === 'complete'
            ? 'Out there, somewhere. Safe travels.'
            : 'All quiet on the launchpad.'

    function launchAgain() {
        setPhase((current) => (current === 'complete' ? 3 : current))
    }

    useEffect(() => {
        if (!sceneRef.current || !canvasRef.current) return
        const scene = createLaunchScene(
            sceneRef.current,
            canvasRef.current,
            launchAgain
        )
        drawing.current = scene
        return () => {
            scene?.destroy()
            drawing.current = null
        }
    }, [])

    useEffect(() => {
        const element = padRef.current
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
            // Launch once the pad itself is on screen, clear of the bottom edge,
            // so the rocket is in view however long the page or tall the screen.
            { rootMargin: '0px 0px -60px 0px' }
        )
        observer.observe(element)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        const scene = drawing.current
        if (typeof phase === 'number') scene?.countdown(phase)
        else if (phase === 'flight') scene?.liftoff()
        else if (phase === 'complete') scene?.arrive()
        scene?.setLaunchable(phase === 'complete')
        if (phase === 'complete') setLaunched(true)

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
            phase === 'flight' ? FLIGHT_MS : 1000
        )
        return () => window.clearTimeout(timer)
    }, [phase])

    return (
        <div
            className="footer-launch"
            data-phase={counting ? 'countdown' : phase}
        >
            <p className="footer-launch-heading">One more small adventure.</p>
            <div
                ref={sceneRef}
                className="footer-launch-scene"
                aria-hidden="true"
            >
                <canvas ref={canvasRef} />
                <span ref={padRef} className="footer-launch-pad" />
                <span className="footer-launch-note">
                    the quiet side of the moon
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
                {launched ? (
                    <button
                        type="button"
                        className="footer-launch-again"
                        aria-disabled={phase !== 'complete'}
                        onClick={launchAgain}
                    >
                        <span aria-hidden="true">[</span>
                        {phase === 'complete' ? 'launch another' : 'launching'}
                        <span aria-hidden="true">]</span>
                    </button>
                ) : null}
            </div>
        </div>
    )
}
