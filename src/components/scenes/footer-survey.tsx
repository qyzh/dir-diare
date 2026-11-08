'use client'

import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { createSurveyScene, type SurveyScene } from '@/lib/canvas/survey-scene'
import { pinSpots, type PinSpot } from '@/lib/canvas/survey-terrain'
import { pinNote, type Survey } from '@/lib/shared/survey-entries'

/**
 * The foot of every page: a survey sheet of the land under the site's
 * "space" header. The terrain is a point cloud (`survey-scene.ts`) that
 * rises once when it scrolls into view; each journal entry is a pin on a
 * hilltop, linking to the entry, taller for longer entries. The map's title
 * block carries the wordmark and the way back up.
 */
export default function FooterSurvey({
    survey,
    year,
}: {
    survey: Survey
    year: number
}) {
    const sceneRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [spots, setSpots] = useState<PinSpot[] | null>(null)
    const [risen, setRisen] = useState(false)
    const words = survey.entries.map((entry) => entry.words).join(',')

    useEffect(() => {
        const host = sceneRef.current
        const canvas = canvasRef.current
        if (!host || !canvas) return
        const counts = words ? words.split(',').map(Number) : []
        const scene: SurveyScene | null = createSurveyScene(
            host,
            canvas,
            (width, height) => setSpots(pinSpots(counts, width, height))
        )
        if (!scene) return

        const rise = () => {
            scene.rise()
            setRisen(true)
        }
        let observer: IntersectionObserver | null = null
        if (
            typeof IntersectionObserver === 'undefined' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            rise()
        } else {
            observer = new IntersectionObserver(
                (entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        rise()
                        observer?.disconnect()
                    }
                },
                { threshold: 0.35 }
            )
            observer.observe(host)
        }
        return () => {
            observer?.disconnect()
            scene.destroy()
        }
    }, [words])

    function climbBackUp() {
        const reduce = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
        document
            .querySelector<HTMLElement>('header a')
            ?.focus({ preventScroll: true })
    }

    const newest = survey.entries.length - 1

    return (
        <div className="footer-survey" data-risen={risen}>
            <div ref={sceneRef} className="footer-survey-scene">
                <canvas ref={canvasRef} aria-hidden="true" />
                {spots && survey.entries.length > 0 ? (
                    <ul
                        className="footer-survey-pins"
                        aria-label="Entries on the map"
                    >
                        {survey.entries.map((entry, i) => {
                            const spot = spots[i]
                            if (!spot) return null
                            return (
                                <li key={entry.slug}>
                                    <Link
                                        href={`/w/${entry.slug}`}
                                        className="survey-pin"
                                        data-newest={i === newest}
                                        data-side={spot.side}
                                        style={
                                            {
                                                '--x': `${spot.x}px`,
                                                '--y': `${spot.y}px`,
                                                '--h': `${spot.height}px`,
                                                '--i': i,
                                            } as CSSProperties
                                        }
                                    >
                                        <span className="survey-pin-label">
                                            <span className="survey-pin-title">
                                                {entry.title}
                                            </span>
                                            {entry.date}
                                        </span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                ) : null}
                <p className="footer-survey-here" aria-hidden="true">
                    you are here, at the bottom of the page
                </p>
            </div>

            <div className="footer-survey-block">
                <div className="footer-survey-row">
                    <span>
                        <Link href="/" className="footer-survey-word">
                            dir<span>—</span>diare
                        </Link>
                        &copy;&thinsp;{year}
                    </span>
                    <span className="footer-survey-motto">
                        a mental dump folder
                    </span>
                </div>
                <dl className="footer-survey-facts">
                    <div>
                        <dt>sheet</dt>
                        <dd>the bottom</dd>
                    </div>
                    <div>
                        <dt>scale</dt>
                        <dd>1 square to 1 day</dd>
                    </div>
                    <div>
                        <dt>last surveyed</dt>
                        <dd>{survey.lastSurveyed ?? 'not yet'}</dd>
                    </div>
                    <div>
                        <dt>elevation</dt>
                        <dd>sea level</dd>
                    </div>
                </dl>
                <div className="footer-survey-row">
                    <span className="footer-survey-note">
                        {pinNote(survey)}
                    </span>
                    <button
                        type="button"
                        className="footer-survey-up"
                        onClick={climbBackUp}
                    >
                        <span aria-hidden="true">[</span>
                        climb back up
                        <span aria-hidden="true">]</span>
                    </button>
                </div>
            </div>
        </div>
    )
}
