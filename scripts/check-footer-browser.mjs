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
// Its label reads "launch another" when ready and "launching" during a launch.
const again = launchpad.getByRole('button')
/** Cells the rocket has climbed; only set while it is in flight. */
const altitude = (target = page) =>
    target.evaluate(
        () => document.querySelector('.footer-launch-scene')?.dataset.altitude
    )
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
    await page.waitForFunction(
        () =>
            Number(
                document.querySelector('.footer-launch-scene')?.dataset.altitude
            ) > 4
    )
    await screenshot('desktop-flight')
    await phase('complete')
    await screenshot('desktop-complete')
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(100)
    await launchpad.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    assert.equal(await launchpad.getAttribute('data-phase'), 'complete')
    console.log(
        'PASS waits until visible, auto countdown and liftoff, no button before the first launch, no replay on re-entry'
    )

    assert.equal(await again.textContent(), '[launch another]')
    await again.click()
    await phase('countdown')
    assert.equal(await again.getAttribute('aria-disabled'), 'true')
    await phase('flight')
    await phase('complete')
    assert.equal(await again.getAttribute('aria-disabled'), 'false')
    console.log('PASS launch another relaunches on request')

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
    await page.waitForTimeout(600)
    assert.equal(await altitude(), undefined, 'rocket animated in flight')
    await phase('complete')
    console.log('PASS reduced motion completes without animating the rocket')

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
