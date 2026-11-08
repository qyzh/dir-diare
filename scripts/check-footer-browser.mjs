// Run against `npm run dev`. Set PLAYWRIGHT_MODULE when Playwright is external.
// Optional: BASE_URL, CHROMIUM_PATH, FOOTER_SCREENSHOT_DIR.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
})
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
page.setDefaultTimeout(15000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const url = `${process.env.BASE_URL || 'http://127.0.0.1:3000'}/about`
const survey = page.locator('.footer-survey')
const risen = () => survey.getAttribute('data-risen')
async function screenshot(name) {
    if (!process.env.FOOTER_SCREENSHOT_DIR) return
    await mkdir(process.env.FOOTER_SCREENSHOT_DIR, { recursive: true })
    await page.locator('footer').screenshot({
        path: join(process.env.FOOTER_SCREENSHOT_DIR, `${name}.png`),
    })
}
/** Opaque canvas pixels, so a blank canvas fails. */
const inked = () =>
    page.evaluate(() => {
        const canvas = document.querySelector('.footer-survey-scene canvas')
        const data = canvas
            .getContext('2d')
            .getImageData(0, 0, canvas.width, canvas.height).data
        let n = 0
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++
        return n
    })

try {
    await page.goto(url)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(1200)
    assert.equal(await risen(), 'false')
    assert.ok((await inked()) > 1000, 'flat plane drawn before the rise')
    await survey.scrollIntoViewIfNeeded()
    await page.waitForFunction(
        () => document.querySelector('.footer-survey')?.dataset.risen === 'true'
    )
    await page.waitForTimeout(2600)
    assert.ok((await inked()) > 5000, 'terrain drawn after the rise')
    await screenshot('desktop-risen')
    console.log('PASS waits until visible, then the land rises')

    const pins = page.locator('.survey-pin')
    const count = await pins.count()
    assert.ok(count > 0 && count <= 12, `pin count ${count}`)
    for (const href of await pins.evaluateAll((links) =>
        links.map((link) => link.getAttribute('href'))
    ))
        assert.match(href, /^\/w\/.+/)
    const labelOpacity = (pin) =>
        pin
            .locator('.survey-pin-label')
            .evaluate((label) => Number(getComputedStyle(label).opacity))
    assert.equal(await labelOpacity(pins.last()), 1, 'newest pin labelled')
    if (count > 1) {
        assert.equal(await labelOpacity(pins.first()), 0)
        await pins.first().hover()
        await page.waitForTimeout(250)
        assert.equal(await labelOpacity(pins.first()), 1, 'hover shows label')
    }
    console.log(
        `PASS ${count} pins link to entries, newest labelled, hover labels`
    )

    const fit = await page.evaluate(() => {
        const cell = parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue(
                '--paper-cell'
            )
        )
        const column = document
            .querySelector('.footer-survey')
            .getBoundingClientRect()
        const scene = document
            .querySelector('.footer-survey-scene')
            .getBoundingClientRect()
        const block = document
            .querySelector('.footer-survey-block')
            .getBoundingClientRect()
        return {
            left: (block.left - column.left) % cell,
            right: block.right - 1 - column.right,
            top: (block.top - scene.top) % cell,
            bottom: (scene.bottom - (block.bottom - 1)) % cell,
        }
    })
    assert.deepEqual(fit, { left: 0, right: 0, top: 0, bottom: 0 })
    console.log('PASS title block edges sit on grid lines')

    await page.getByRole('button', { name: 'climb back up' }).click()
    await page.waitForFunction(() => window.scrollY === 0)
    console.log('PASS climb back up returns to the top')

    for (const width of [360, 375, 768, 1280]) {
        await page.setViewportSize({ width, height: 1000 })
        assert.equal(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth
            ),
            true,
            `page overflow at ${width}px`
        )
    }
    console.log('PASS responsive widths 360, 375, 768, 1280')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 375, height: 900 })
    await page.reload()
    await page.waitForFunction(
        () => document.querySelector('.footer-survey')?.dataset.risen === 'true'
    )
    await survey.scrollIntoViewIfNeeded()
    assert.ok((await inked()) > 2000, 'terrain drawn with reduced motion')
    await screenshot('mobile-reduced')
    console.log('PASS reduced motion shows the risen land at once')

    assert.deepEqual(errors, [], 'uncaught browser errors')
    console.log('PASS no uncaught browser errors')
} finally {
    await browser.close()
}
