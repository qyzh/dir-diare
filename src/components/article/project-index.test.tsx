import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProjectIndex, yearMarks, type ProjectIndexItem } from './project-index'

const project = (
    slug: string,
    publishedAt: string,
    extra: Partial<ProjectIndexItem> = {}
): ProjectIndexItem => ({
    _id: slug,
    slug,
    title: slug,
    publishedAt,
    ...extra,
})

describe('yearMarks', () => {
    it('marks only the first project of each year', () => {
        expect(
            yearMarks([
                { publishedAt: '2026-11-04T17:13:00.000Z' },
                { publishedAt: '2026-04-15T00:30:00.000Z' },
                { publishedAt: '2024-03-21' },
                { publishedAt: '2018-11-03' },
                { publishedAt: '2018-10-31' },
            ])
        ).toEqual(['2026', null, '2024', '2018', null])
    })

    it('reads a bare date as that day, not the day before', () => {
        expect(yearMarks([{ publishedAt: '2024-01-01' }])).toEqual(['2024'])
    })
})

describe('ProjectIndex', () => {
    const projects = [
        project('newest', '2026-04-15', {
            image: '/a.png',
            liveUrl: 'https://a.example.com',
        }),
        project('older', '2026-01-02', {
            repoUrl: 'https://git.example.com/older',
        }),
    ]
    const html = renderToStaticMarkup(<ProjectIndex projects={projects} />)

    it('links each row to its project page', () => {
        expect(html).toContain('href="/l/newest"')
        expect(html).toContain('href="/l/older"')
    })

    it('shows the latest project on the plate first', () => {
        expect(html).toContain('~/l/</span>newest')
    })

    it('says which projects have a live site or source', () => {
        expect(html.match(/live site/g)).toHaveLength(1)
        expect(html.match(/>source</g)).toHaveLength(1)
    })

    it('writes a shared year once', () => {
        expect(html.match(/>2026</g)).toHaveLength(1)
    })
})
