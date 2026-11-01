import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProjectLinks } from './project-links'

describe('ProjectLinks', () => {
    it('renders nothing when the project has no links', () => {
        expect(renderToStaticMarkup(<ProjectLinks />)).toBe('')
    })

    it('opens each link in a new tab without leaking the opener', () => {
        const html = renderToStaticMarkup(
            <ProjectLinks
                liveUrl="https://work.example.com/app"
                repoUrl="https://git.example.com/work"
            />
        )
        expect(html).toContain('href="https://work.example.com/app"')
        expect(html).toContain('href="https://git.example.com/work"')
        expect(html.match(/target="_blank"/g)).toHaveLength(2)
        expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(2)
        expect(html).toContain('Open live site')
        expect(html).toContain('View source')
        expect(html.match(/opens in a new tab/g)).toHaveLength(2)
    })

    it('shows only the link that is set', () => {
        const live = renderToStaticMarkup(
            <ProjectLinks liveUrl="https://work.example.com" />
        )
        expect(live).toContain('Open live site')
        expect(live).not.toContain('View source')

        const repo = renderToStaticMarkup(
            <ProjectLinks repoUrl="https://git.example.com/work" />
        )
        expect(repo).toContain('View source')
        expect(repo).not.toContain('Open live site')
    })
})
