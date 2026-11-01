// Run against `npm run dev` (use `localhost`, not 127.0.0.1: Next blocks dev
// resources for other hosts and the page then never hydrates).
// Set PLAYWRIGHT_MODULE when Playwright is external.
// Optional: BASE_URL, CHROMIUM_PATH, PROJECT_SLUG, PROJECT_SCREENSHOT_DIR.
// Checks a project page's cover plate: 2:1, edges on the graph paper's lines,
// no sideways scroll, and the develop animation off under reduced motion.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const baseUrl = process.env.BASE_URL || 'http://localhost:3000'
const shotDir = process.env.PROJECT_SCREENSHOT_DIR
if (shotDir) await mkdir(shotDir, { recursive: true })

const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
})
const errors = []

async function slugs() {
    if (process.env.PROJECT_SLUG) return [process.env.PROJECT_SLUG]
    const html = await (await fetch(`${baseUrl}/l`)).text()
    const found = [...html.matchAll(/href="\/l\/([^"/]+)"/g)].map((m) => m[1])
    return [...new Set(found)]
}

/** Distance from `value` to the nearest multiple of `cell`. */
const offGrid = (value, cell) => {
    const r = ((value % cell) + cell) % cell
    return Math.min(r, cell - r)
}

async function check(slug, width, reducedMotion) {
    const context = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`${baseUrl}/l/${slug}`)

    if ((await page.locator('.cover-plate').count()) === 0) {
        console.log(`skip ${slug} @${width}: no cover`)
        await context.close()
        return
    }
    // The cover reveals with its stagger line, after hydration.
    await page.locator('.t-stagger.is-shown .cover-plate').waitFor()

    const m = await page.evaluate(() => {
        const rect = (el) => el.getBoundingClientRect()
        const plate = document.querySelector('.cover-plate')
        const sheet = document.querySelector('.cover-sheet')
        const sheetStyle = getComputedStyle(sheet)
        const img = plate.querySelector('img')
        window.scrollTo(200, 0)
        return {
            plate: rect(plate).toJSON(),
            sheet: rect(sheet).toJSON(),
            cell: parseFloat(sheetStyle.backgroundSize),
            gridX: parseFloat(sheetStyle.backgroundPosition),
            animation: getComputedStyle(img).animationName,
            scrollX: window.scrollX,
        }
    })

    const label = `${slug} @${width}${reducedMotion ? ' reduced' : ''}`
    const { plate, sheet, cell, gridX } = m
    const tol = 1
    // Border boxes: left/top borders sit on a line, right/bottom borders on the
    // next line (the plate is one pixel wider and taller than its cells).
    const checks = {
        left: offGrid(plate.left - sheet.left - gridX, cell),
        right: offGrid(plate.right - 1 - sheet.left - gridX, cell),
        top: offGrid(plate.top - sheet.top, cell),
        bottom: offGrid(plate.bottom - 1 - sheet.top, cell),
    }
    for (const [edge, off] of Object.entries(checks))
        assert.ok(off <= tol, `${label}: ${edge} edge is ${off}px off a line`)
    const ratio = (plate.width - 1) / (plate.height - 1)
    assert.ok(Math.abs(ratio - 2) < 0.02, `${label}: plate ratio ${ratio}`)
    assert.equal(m.scrollX, 0, `${label}: page scrolls sideways`)
    assert.equal(
        m.animation,
        reducedMotion ? 'none' : 'plate-develop',
        `${label}: develop animation`
    )

    if (shotDir && !reducedMotion)
        await page.screenshot({
            path: join(shotDir, `${slug}-${width}.png`),
            fullPage: false,
        })
    console.log(`ok ${label}: cell ${cell.toFixed(2)}px`)
    await context.close()
}

const list = await slugs()
assert.ok(list.length > 0, 'no project to check')
for (const slug of list)
    for (const width of [1280, 800, 560, 390]) await check(slug, width, false)
await check(list[0], 1280, true)

await browser.close()
assert.deepEqual(errors, [], `browser errors: ${errors.join('; ')}`)
console.log('project page checks passed')
