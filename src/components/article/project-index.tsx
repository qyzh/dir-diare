'use client'

import Link from 'next/link'
import { useState } from 'react'
import { formatDate, parseDate } from '@/lib/shared/utils'
import type { ArtPost } from '@/lib/server/content/art-posts'
import { ManagedImage } from '@/components/ui/managed-image'

export type ProjectIndexItem = Pick<
    ArtPost,
    | '_id'
    | 'slug'
    | 'title'
    | 'summary'
    | 'publishedAt'
    | 'image'
    | 'liveUrl'
    | 'repoUrl'
> & {
    /** Tiny preview of `image`, when its upload has one stored. */
    imageBlur?: string
}

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

const FADE =
    'transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] motion-reduce:transition-none'

/**
 * The year is written in the margin once, on the first project of that year.
 * Projects arrive newest first.
 */
export function yearMarks(projects: Pick<ArtPost, 'publishedAt'>[]) {
    let last: number | null = null
    return projects.map(({ publishedAt }) => {
        const year = parseDate(publishedAt).getFullYear()
        const mark = year === last ? null : String(year)
        last = year
        return mark
    })
}

/**
 * The projects list: one cover plate above a listing of rows. Pointing at or
 * focusing a row shows that project's cover on the plate; the latest is shown
 * first. Phones skip the plate and give each row a small thumbnail instead.
 */
export function ProjectIndex({ projects }: { projects: ProjectIndexItem[] }) {
    const [active, setActive] = useState(0)
    const marks = yearMarks(projects)
    const shown = projects[active]

    return (
        <>
            <div
                aria-hidden
                className="relative mt-7 hidden aspect-[2/1] border border-line bg-bg-header sm:block"
            >
                <div className="absolute inset-0 overflow-hidden">
                    {projects.map((project, i) =>
                        project.image ? (
                            <ManagedImage
                                key={project._id}
                                src={project.image}
                                alt=""
                                fill
                                fade={false}
                                retry={false}
                                blurDataURL={project.imageBlur}
                                style={{ objectFit: 'contain' }}
                                priority={i === 0}
                                sizes="704px"
                                className={`object-contain ${FADE} ${
                                    i === active ? 'opacity-100' : 'opacity-0'
                                }`}
                            />
                        ) : null
                    )}
                </div>
                {CORNERS.map((corner) => (
                    <i
                        key={corner}
                        data-corner={corner}
                        className="cover-plate-cross"
                    />
                ))}
                {shown ? (
                    <span className="absolute bottom-2.5 left-3 bg-bg-header/85 px-1.5 py-0.5 text-xs text-text-dim">
                        <span className="text-accent">~/l/</span>
                        {shown.slug}
                    </span>
                ) : null}
            </div>

            <div className="mt-5">
                {projects.map((project, i) => {
                    const year = marks[i]
                    // On phones the year takes its own line, so the rest
                    // move down one row when it is there.
                    const row = year ? 'row-start-2' : 'row-start-1'
                    const nextRow = year ? 'row-start-3' : 'row-start-2'
                    const thumbRows = year
                        ? 'row-start-2 row-end-4'
                        : 'row-start-1 row-end-3'

                    return (
                        <Link
                            key={project._id}
                            href={`/l/${project.slug}`}
                            onMouseEnter={() => setActive(i)}
                            onFocus={() => setActive(i)}
                            className="journal-row group -mx-3 grid grid-cols-[1fr_96px] gap-x-3.5 gap-y-1.5 rounded-[3px] px-3 py-4 focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:outline-none sm:-mx-4 sm:grid-cols-[64px_1fr_auto] sm:gap-x-4 sm:px-4"
                        >
                            <span aria-hidden className="journal-row-dither" />
                            {year ? (
                                <span
                                    className="col-span-2 row-start-1 origin-left -rotate-[4deg] pt-0.5 text-[1.35rem] leading-none text-accent-dim sm:col-span-1 sm:text-[1.55rem]"
                                    style={{
                                        fontFamily:
                                            'var(--font-reenie-beanie), cursive',
                                    }}
                                >
                                    {year}
                                </span>
                            ) : null}
                            <span
                                className={`col-start-1 ${row} block sm:col-start-2 sm:row-start-1`}
                            >
                                <h2 className="font-serif text-[1.375rem] leading-tight text-text-mid transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-accent group-focus-visible:text-accent">
                                    {project.title}
                                </h2>
                                {project.summary ? (
                                    <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-text-dim transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:text-text-main group-focus-visible:text-text-main">
                                        {project.summary}
                                    </p>
                                ) : null}
                            </span>
                            <span
                                className={`col-start-1 ${nextRow} flex gap-3 text-xs leading-[1.8] whitespace-nowrap text-text-muted sm:col-start-3 sm:row-start-1 sm:flex-col sm:gap-0 sm:text-right`}
                            >
                                <span>{formatDate(project.publishedAt)}</span>
                                {project.liveUrl ? (
                                    <span className="text-text-dim">
                                        live site
                                    </span>
                                ) : null}
                                {project.repoUrl ? (
                                    <span className="text-text-dim">
                                        source
                                    </span>
                                ) : null}
                            </span>
                            <span
                                aria-hidden
                                className={`relative col-start-2 ${thumbRows} mt-1 aspect-[2/1] self-start border border-line bg-bg-header sm:hidden`}
                            >
                                {project.image ? (
                                    <ManagedImage
                                        src={project.image}
                                        alt=""
                                        fill
                                        fade={false}
                                        retry={false}
                                        blurDataURL={project.imageBlur}
                                        style={{ objectFit: 'contain' }}
                                        sizes="96px"
                                        // On phones the first thumbnail is
                                        // the largest image above the fold.
                                        loading={i === 0 ? 'eager' : 'lazy'}
                                        className="object-contain brightness-[0.8] grayscale group-focus-visible:brightness-100 group-focus-visible:grayscale-0 group-active:brightness-100 group-active:grayscale-0"
                                    />
                                ) : null}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </>
    )
}
