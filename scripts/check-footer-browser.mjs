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
const launchpad = page.locator('.footer-launch')
const phase = (value) =>
    page.waitForFunction(
        (expected) =>
            document.querySelector('.footer-launch')?.dataset.phase ===
            expected,
        value
    )
async function screenshot(name) {
    if (!process.env.FOOTER_SCREENSHOT_DIR) return
    await mkdir(process.env.FOOTER_SCREENSHOT_DIR, { recursive: true })
    await page.locator('footer').screenshot({
        path: join(process.env.FOOTER_SCREENSHOT_DIR, `${name}.png`),
    })
}

try {
    await page.goto(url)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(1200)
    await phase('ready')
    assert.equal(await launchpad.getByRole('button').count(), 0)
    await launchpad.scrollIntoViewIfNeeded()
    await phase('countdown')
    // The surrounding site reveal must finish before visual assertions.
    await page.waitForFunction(() => {
        let node = document.querySelector('footer')
        while (node) {
            const style = getComputedStyle(node)
            if (
                Number(style.opacity) < 1 ||
                !['none', 'blur(0px)'].includes(style.filter)
            )
                return false
            node = node.parentElement
        }
        return true
    })
    await screenshot('desktop-countdown')
    await phase('flight')
    await page.waitForFunction(() => {
        const vehicle = document.querySelector('.footer-launch-vehicle')
        return new DOMMatrix(getComputedStyle(vehicle).transform).m42 < -40
    })
    await screenshot('desktop-flight')
    await phase('complete')
    await screenshot('desktop-complete')
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(100)
    await launchpad.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    assert.equal(await launchpad.getAttribute('data-phase'), 'complete')
    console.log(
        'PASS waits until visible, auto countdown and liftoff, no button, no replay on re-entry'
    )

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
    await launchpad.scrollIntoViewIfNeeded()
    await phase('flight')
    const motion = await page
        .locator('.footer-launch-vehicle')
        .evaluate((element) => ({
            animation: getComputedStyle(element).animationName,
            opacity: getComputedStyle(element).opacity,
        }))
    assert.deepEqual(motion, { animation: 'none', opacity: '0' })
    await phase('complete')
    console.log('PASS reduced motion completes without vehicle animation')

    await screenshot('mobile-complete')

    const touch = await browser.newContext({
        viewport: { width: 375, height: 900 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
    })
    const mobile = await touch.newPage()
    await mobile.goto(url)
    mobile.on('pageerror', (error) => errors.push(error.message))
    await mobile.locator('.footer-launch').scrollIntoViewIfNeeded()
    await mobile.waitForFunction(
        () =>
            document.querySelector('.footer-launch')?.dataset.phase ===
            'complete'
    )
    await touch.close()
    assert.deepEqual(errors, [], 'uncaught browser errors')
    console.log(
        'PASS automatic mobile launch without tapping and no uncaught browser errors'
    )
} finally {
    await browser.close()
}
