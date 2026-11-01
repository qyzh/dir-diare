// Run against `npm run dev` (use `localhost`, not 127.0.0.1: Next blocks dev
// resources for other hosts and the page then never hydrates).
// Set PLAYWRIGHT_MODULE when Playwright is external.
// Optional: BASE_URL, CHROMIUM_PATH, POST_SLUG, RELATED_SCREENSHOT_DIR.
// Checks the end of a journal post that has related posts: the footer's order
// (actions, related posts, back link), the campfire clear of the listing line,
// no wrapped dates, no sideways scroll, and the back link as a real tap target.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const baseUrl = process.env.BASE_URL || 'http://localhost:3000'
const shotDir = process.env.RELATED_SCREENSHOT_DIR
if (shotDir) await mkdir(shotDir, { recursive: true })

const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
})
const errors = []

async function slugs() {
    if (process.env.POST_SLUG) return [process.env.POST_SLUG]
    const html = await (await fetch(`${baseUrl}/w`)).text()
    const found = [...html.matchAll(/href="\/w\/([^"/]+)"/g)].map((m) => m[1])
    return [...new Set(found)]
}

async function check(slug, width, reducedMotion = false) {
    const context = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    // Kudos are mocked so the check never writes to the real database.
    await page.route('**/api/posts/*/kudos', (route) => {
        const send = route.request().method() === 'POST'
        return route.fulfill({ json: { kudos: send ? 3 : 2, sent: send } })
    })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`${baseUrl}/w/${slug}`)
    await page.locator('.t-stagger.is-shown').first().waitFor()

    if ((await page.locator('#related-posts-heading').count()) === 0) {
        console.log(`skip ${slug} @${width}: no related posts`)
        await context.close()
        return false
    }
    await page.addStyleTag({
        content: 'nextjs-portal{display:none!important}',
    })

    const m = await page.evaluate(() => {
        const rect = (el) => el.getBoundingClientRect().toJSON()
        const footer = document.querySelector('main footer')
        const section = footer.querySelector('section')
        const sprite = section.querySelector('img')
        const listing = [...section.querySelectorAll('p')].find((p) =>
            p.textContent.includes('$')
        )
        const back = [...footer.querySelectorAll('a')].find((a) =>
            a.textContent.includes('Back to')
        )
        const kudos = footer.querySelector('button[aria-pressed]')
        const share = footer.querySelector('button[aria-haspopup="menu"]')
        const tagLinks = [
            ...footer.querySelectorAll('nav[aria-label="Post tags"] a'),
        ]
        const times = [...section.querySelectorAll('time')]
        const lineHeight = (el) => parseFloat(getComputedStyle(el).lineHeight)
        window.scrollTo(200, 0)
        return {
            kudos: rect(kudos),
            shareBorder: getComputedStyle(share).borderTopStyle,
            shareHeight: rect(share).height,
            tags: tagLinks.map((a) => a.textContent.trim()),
            section: rect(section),
            sprite: rect(sprite),
            listing: rect(listing),
            back: rect(back),
            backText: back.textContent.trim(),
            backTransform: getComputedStyle(back).textTransform,
            backAlign: getComputedStyle(back.parentElement).textAlign,
            dates: times.map((t) => ({
                height: rect(t).height,
                line: lineHeight(t) || rect(t).height,
            })),
            rows: section.querySelectorAll('li').length,
            count: listing.nextElementSibling?.textContent,
            scrollX: window.scrollX,
        }
    })

    const label = `${slug} @${width}${reducedMotion ? ' reduced' : ''}`
    assert.ok(m.tags.length > 0, `${label}: no tag folders`)
    for (const t of m.tags)
        assert.ok(
            /^[a-z0-9-]+\/$/.test(t),
            `${label}: tag "${t}" is not a folder`
        )
    assert.ok(
        m.kudos.height >= 44,
        `${label}: kudos is ${m.kudos.height}px tall`
    )
    assert.notEqual(m.shareBorder, 'dashed', `${label}: share still has a box`)
    assert.ok(m.shareHeight >= 44, `${label}: share is ${m.shareHeight}px tall`)
    assert.ok(
        m.kudos.top < m.section.top,
        `${label}: actions come before related posts`
    )
    assert.ok(m.section.bottom <= m.back.top, `${label}: back link comes last`)
    assert.ok(
        m.sprite.bottom <= m.listing.top,
        `${label}: campfire overlaps the listing line`
    )
    assert.ok(m.rows > 0, `${label}: no related rows`)
    assert.ok(
        m.count.startsWith(`${m.rows} post`),
        `${label}: count "${m.count}"`
    )
    for (const d of m.dates)
        assert.ok(
            d.height < d.line * 1.6 || d.height < 24,
            `${label}: a date wraps`
        )
    assert.equal(m.scrollX, 0, `${label}: page scrolls sideways`)
    assert.ok(
        m.back.height >= 40,
        `${label}: back link is ${m.back.height}px tall`
    )
    assert.notEqual(
        m.backTransform,
        'uppercase',
        `${label}: back link is uppercase`
    )
    assert.ok(
        /^Back to /.test(m.backText),
        `${label}: back link says "${m.backText}"`
    )

    if (width === 1280) {
        // Sending kudos draws the heart; reduced motion skips the drawing.
        const button = page.locator('main footer button[aria-pressed]')
        await button.click()
        await page.waitForSelector('main footer button[aria-pressed="true"]')
        const drawn = await page.evaluate(() => {
            const heart = document.querySelector('main footer .kudos-heart')
            const line = heart.querySelector('.kudos-heart__line')
            return {
                drawing: heart.classList.contains('is-drawing'),
                animation: getComputedStyle(line).animationName,
                tinted: Boolean(heart.querySelector('.kudos-heart__fill')),
            }
        })
        assert.ok(drawn.drawing && drawn.tinted, `${label}: heart not inked`)
        assert.equal(
            drawn.animation,
            reducedMotion ? 'none' : 'ink-circle',
            `${label}: heart animation`
        )
    }

    if (shotDir) {
        // Let the footer's reveal play, and keep the sticky nav out of the clip.
        await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight)
            document
                .querySelectorAll(
                    'body > header, header.sticky, nav:not([aria-label="Post tags"])'
                )
                .forEach((el) => (el.style.visibility = 'hidden'))
        })
        await page.waitForTimeout(2500)
        const box = await page.evaluate(() => {
            const footer = document.querySelector('main footer')
            const r = footer.getBoundingClientRect()
            return { y: r.top + window.scrollY, h: r.height }
        })
        await page.screenshot({
            path: join(shotDir, `${slug}-${width}.png`),
            fullPage: true,
            clip: { x: 0, y: box.y - 24, width, height: box.h + 48 },
        })
    }
    console.log(`ok ${label}: ${m.rows} related rows`)
    await context.close()
    return true
}

let checked = 0
let first
for (const slug of await slugs())
    for (const width of [1280, 800, 390])
        if (await check(slug, width)) {
            checked++
            first ??= slug
        }

if (first) await check(first, 1280, true)

await browser.close()
assert.ok(checked > 0, 'no post with related posts to check')
assert.deepEqual(errors, [], `browser errors: ${errors.join('; ')}`)
console.log('related posts and footer checks passed')
