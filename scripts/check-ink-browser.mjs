// Start the site first. PLAYWRIGHT_MODULE may point to an external installation.
// Optional: BASE_URL, CHROMIUM_PATH, INK_SCREENSHOT_DIR.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url, {
    jsx: true,
    alias: { '@': resolve('src') },
})
const {
    AnnotationComponent,
    MarkComponent,
    UnderlineComponent,
    StrikeComponent,
    CircleComponent,
} = await jiti.import(resolve('mdx-components.tsx'))
const { watchMobileAnnotation } = await jiti.import(
    resolve('src/components/mdx/annotation-mark.tsx')
)
const p = (...children) =>
    h(
        'p',
        { className: 'text-text-main leading-[1.7] my-[1.25em]' },
        ...children
    )
const note = (text, children, position = 'right') =>
    h(AnnotationComponent, { note: text, position }, children)
const fixture = renderToStaticMarkup(
    h(
        'article',
        {
            className:
                'journal-article-body max-w-[68ch] mx-auto overflow-visible',
        },
        p(
            note(
                'a longer handwritten note at the start of a paragraph',
                'word'
            ),
            ' begins this paragraph. The following words should remain readable without overlapping any part of the annotation. More text follows on the next line.'
        ),
        p(
            'Here is a phrase with ',
            note(
                'multiple lines of handwritten context that should stay inside the article and avoid the next paragraph',
                'a longer annotated passage that wraps across the available reading width on a phone',
                'left'
            ),
            ' and some text afterwards to check the following lines.'
        ),
        p(
            note('first note', 'one'),
            ' and ',
            note('another note next to the first one', 'two'),
            ' are close together in this sentence. The body should stay readable.'
        ),
        p(
            'At the right of this line: ',
            h(
                AnnotationComponent,
                { note: 'edge note', 'data-probe': 'edge' },
                'end'
            )
        ),
        p(
            h(AnnotationComponent, {}, 'annotation without a note'),
            ' should not reserve room for a note.'
        ),
        p(
            h(
                MarkComponent,
                {},
                'A marker swipe with enough words to wrap across several lines on a phone'
            ),
            ' then ',
            h(
                UnderlineComponent,
                {},
                'a wavy underline that can also wrap onto more than one line'
            ),
            '.'
        ),
        p(
            h(
                StrikeComponent,
                {
                    note: 'a correction with enough words to wrap safely on a phone',
                },
                'old wording'
            ),
            ' becomes ',
            h(CircleComponent, {}, 'circled text'),
            '.'
        ),
        p('Following paragraph: annotations should never overlap this text.')
    )
)
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
})
const page = await browser.newPage({ viewport: { width: 375, height: 1000 } })
page.setDefaultTimeout(15000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
async function load(width, reducedMotion = 'no-preference') {
    await page.setViewportSize({ width, height: 1200 })
    await page.emulateMedia({ reducedMotion })
    await page.goto(
        `${process.env.BASE_URL || 'http://127.0.0.1:3000'}/about`,
        { waitUntil: 'domcontentloaded', timeout: 45000 }
    )
    await page.waitForSelector('.t-stagger.is-shown')
    await page.evaluate((html) => {
        document.querySelector('main').innerHTML = html
    }, fixture)
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate((source) => {
        window.annotationCleanup?.forEach((cleanup) => cleanup())
        const watch = new Function(`return (${source})`)()
        window.annotationCleanup = [
            ...document.querySelectorAll('.annotation-mark'),
        ].map(watch)
    }, watchMobileAnnotation.toString())
    await page.evaluate(
        () =>
            new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            )
    )
}
async function screenshot(name) {
    if (!process.env.INK_SCREENSHOT_DIR) return
    await mkdir(process.env.INK_SCREENSHOT_DIR, { recursive: true })
    await page.screenshot({
        path: join(process.env.INK_SCREENSHOT_DIR, `${name}.png`),
        fullPage: true,
    })
}
try {
    for (const width of [360, 375, 390, 768]) {
        await load(width, 'reduce')
        await screenshot(`mobile-${width}`)
        const issues = await page.evaluate(() => {
            const article = document.querySelector('article')
            const bounds = article.getBoundingClientRect()
            const tags = [
                ...article.querySelectorAll(
                    '.annotation-mark__tag, .strike-mark__note'
                ),
            ]
            const problems = []
            for (const tag of tags) {
                const rect = tag.getBoundingClientRect()
                if (
                    rect.left < bounds.left - 3 ||
                    rect.right > bounds.right + 3
                )
                    problems.push(`note outside article: ${tag.textContent}`)
            }
            const walker = document.createTreeWalker(
                article,
                NodeFilter.SHOW_TEXT
            )
            const range = document.createRange()
            while (walker.nextNode()) {
                const node = walker.currentNode
                if (
                    node.parentElement.closest(
                        '.annotation-mark__tag, .strike-mark__note'
                    ) ||
                    !node.textContent.trim()
                )
                    continue
                range.selectNodeContents(node)
                for (const text of range.getClientRects())
                    for (const tag of tags) {
                        const rect = tag.getBoundingClientRect()
                        if (
                            Math.min(text.right, rect.right) -
                                Math.max(text.left, rect.left) >
                                2 &&
                            Math.min(text.bottom, rect.bottom) -
                                Math.max(text.top, rect.top) >
                                2
                        )
                            problems.push(
                                `note overlaps body: ${node.textContent.slice(0, 30)}`
                            )
                    }
            }
            for (let i = 0; i < tags.length; i++)
                for (let j = i + 1; j < tags.length; j++) {
                    const a = tags[i].getBoundingClientRect(),
                        b = tags[j].getBoundingClientRect()
                    if (
                        Math.min(a.right, b.right) - Math.max(a.left, b.left) >
                            2 &&
                        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) >
                            2
                    )
                        problems.push('notes overlap each other')
                }
            if (document.documentElement.scrollWidth > innerWidth)
                problems.push('page overflow')
            return problems
        })
        assert.deepEqual(issues, [], `mobile layout at ${width}px`)
        const placement = await page.evaluate(() => {
            const mark = document.querySelector('.annotation-mark')
            const note = mark.querySelector('.annotation-mark__tag')
            const anchor = mark.getBoundingClientRect()
            const tag = note.getBoundingClientRect()
            return {
                above: tag.bottom < anchor.top,
                beside: tag.left > anchor.right,
                angle: parseFloat(
                    mark.style.getPropertyValue('--annotation-arrow-angle')
                ),
                edgeSide: document.querySelector('[data-probe="edge"]').dataset
                    .mobileSide,
            }
        })
        assert.ok(
            placement.above && placement.beside,
            'floating side note above the word'
        )
        assert.ok(
            Math.abs(Math.cos((placement.angle * Math.PI) / 180)) > 0.2,
            'arrow is angled, not vertical'
        )
        if (width <= 390)
            assert.equal(
                placement.edgeSide,
                'left',
                'right-edge note flips to the left'
            )
    }
    console.log(
        'PASS notes stay inside the article and clear body text/other notes at 360, 375, 390, 768px'
    )
    for (const width of [375, 1024]) {
        await load(width)
        const animations = await page.evaluate(() => {
            const selectors = [
                '.marker-mark',
                '.underline-mark',
                '.strike-mark__text',
                '.annotation-mark__note',
                '.circle-mark__ink path',
            ]
            return selectors.map((selector) => {
                const node = document.querySelector(selector)
                const style = getComputedStyle(
                    node,
                    selector === '.strike-mark__text' ? '::after' : null
                )
                return {
                    selector,
                    name: style.animationName,
                    count: style.animationIterationCount,
                }
            })
        })
        assert.ok(
            animations.every(
                (item) => item.name !== 'none' && item.count === '1'
            ),
            JSON.stringify(animations)
        )
        await page.waitForTimeout(1800)
        const finished = await page.evaluate(() =>
            document
                .querySelector('article')
                .getAnimations({ subtree: true })
                .every((animation) => animation.playState === 'finished')
        )
        assert.equal(finished, true, 'ink animations finish once')
        await screenshot(`ink-finished-${width}`)
        await load(width, 'reduce')
        const active = await page.evaluate(
            () =>
                document
                    .querySelector('article')
                    .getAnimations({ subtree: true })
                    .filter((animation) => animation.playState === 'running')
                    .length
        )
        assert.equal(active, 0, 'reduced motion shows finished ink immediately')
    }
    await load(375, 'reduce')
    await page.setViewportSize({ width: 1024, height: 1200 })
    await page.waitForFunction(
        () =>
            !document
                .querySelector('.annotation-mark')
                .style.getPropertyValue('--annotation-note-left')
    )
    assert.equal(
        await page
            .locator('.annotation-mark')
            .first()
            .evaluate((element) => getComputedStyle(element).display),
        'inline-block'
    )
    assert.equal(
        await page
            .locator('.annotation-mark__tag')
            .first()
            .evaluate((element) => getComputedStyle(element).position),
        'absolute'
    )
    await page.setViewportSize({ width: 375, height: 1200 })
    await page.waitForFunction(() =>
        document
            .querySelector('.annotation-mark')
            .style.getPropertyValue('--annotation-note-left')
    )
    console.log(
        'PASS original floating desktop layout and mobile correction on resize'
    )
    await load(375)
    await page.evaluate(() => {
        const article = document.querySelector('article')
        const reveal = document.createElement('div')
        reveal.className = 't-stagger'
        article.replaceWith(reveal)
        reveal.append(article)
    })
    assert.equal(
        await page
            .locator('.marker-mark')
            .evaluate(
                (element) => getComputedStyle(element).animationPlayState
            ),
        'paused',
        'ink waits for the surrounding article reveal'
    )
    await page.evaluate(() =>
        document.querySelector('main .t-stagger').classList.add('is-shown')
    )
    assert.equal(
        await page
            .locator('.marker-mark')
            .evaluate(
                (element) => getComputedStyle(element).animationPlayState
            ),
        'running'
    )
    await page.waitForTimeout(1800)
    assert.equal(
        await page
            .locator('.marker-mark')
            .evaluate((element) =>
                element
                    .getAnimations()
                    .every((animation) => animation.playState === 'finished')
            ),
        true
    )
    console.log('PASS ink waits for the article reveal and completes afterward')
    assert.deepEqual(errors, [], 'browser errors')
    console.log(
        'PASS all five ink effects animate once, respect reduced motion, and produce no browser errors'
    )
} finally {
    await browser.close()
}
