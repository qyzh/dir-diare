'use client'

import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { createSurveyScene, type SurveyScene } from '@/lib/canvas/survey-scene'
import { pinSpots, type PinSpot } from '@/lib/canvas/survey-terrain'
import { pinNote, type Survey } from '@/lib/shared/survey-entries'
import ThemePicker from '@/components/shell/theme-picker'

/**
 * The foot of every page: on `/` (`survey !== null`), full valley hills rise
 * into view beneath a horizon glow with six golden fireflies and pinned journal
 * entries. On inner pages (`survey === null`), renders a compact zero-DB
 * shallow ground ridge with four fireflies and no entry pins.
 */
export default function FooterSurvey({
    survey,
    year,
}: {
    survey: Survey | null
    year: number
}) {
    const shallow = survey === null
    const sceneRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [spots, setSpots] = useState<PinSpot[] | null>(null)
    const [risen, setRisen] = useState(shallow)
    const words = survey
        ? survey.entries.map((entry) => entry.words).join(',')
        : ''

    useEffect(() => {
        const host = sceneRef.current
        const canvas = canvasRef.current
        if (!host || !canvas) return
        const counts = words ? words.split(',').map(Number) : []
        const scene: SurveyScene | null = createSurveyScene(
            host,
            canvas,
            (width, height) => {
                if (!shallow) setSpots(pinSpots(counts, width, height))
            },
            shallow ? 'shallow' : 'full'
        )
        if (!scene) return

        if (shallow) {
            setRisen(true)
            return () => scene.destroy()
        }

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
    }, [shallow, words])

    function climbBackUp() {
        const reduce = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
        document
            .querySelector<HTMLElement>('header a')
            ?.focus({ preventScroll: true })
    }

    const newest = survey ? survey.entries.length - 1 : -1

    return (
        <div
            className="footer-survey"
            data-risen={risen}
            data-variant={shallow ? 'shallow' : 'full'}
        >
            <div ref={sceneRef} className="footer-survey-scene">
                <div className="footer-survey-horizon" aria-hidden="true" />
                <canvas ref={canvasRef} aria-hidden="true" />
                {!shallow && survey && spots && survey.entries.length > 0 ? (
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
                {!shallow ? (
                    <p className="footer-survey-here" aria-hidden="true">
                        you are here, at the bottom of the page
                    </p>
                ) : null}
            </div>

            <div className="footer-survey-strip">
                <div className="footer-survey-strip-meta">
                    <span>
                        <Link href="/" className="footer-survey-word hit-area">
                            dir<span>—</span>diare
                        </Link>
                        &copy;&thinsp;{year}
                    </span>
                    <span className="footer-survey-sep" aria-hidden="true">
                        ·
                    </span>
                    <span className="footer-survey-motto">
                        a mental dump folder
                    </span>
                    {!shallow && survey ? (
                        <>
                            <span
                                className="footer-survey-sep"
                                aria-hidden="true"
                            >
                                ·
                            </span>
                            <span className="footer-survey-note">
                                {pinNote(survey)}
                            </span>
                        </>
                    ) : null}
                </div>
                <div className="flex items-center gap-3">
                    <ThemePicker />
                    <button
                        type="button"
                        className="footer-survey-up hit-area"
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
