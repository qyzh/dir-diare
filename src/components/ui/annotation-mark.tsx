'use client'

import React, { useEffect, useRef, type ComponentPropsWithoutRef } from 'react'

// Mobile uses the same floating notes as desktop, fitted above the text line.
export function watchMobileAnnotation(element: HTMLElement) {
    const note = element.querySelector<HTMLElement>('.annotation-mark__tag')
    if (!note) return () => {}
    const tag = note
    const media = window.matchMedia('(max-width: 768px)')
    const properties = [
        '--annotation-note-left',
        '--annotation-note-top',
        '--annotation-space',
        '--annotation-max-width',
        '--annotation-arrow-x',
        '--annotation-arrow-y',
        '--annotation-arrow-length',
        '--annotation-arrow-angle',
    ]
    function measure() {
        if (!media.matches) {
            properties.forEach((property) =>
                element.style.removeProperty(property)
            )
            delete element.dataset.mobileSide
            return
        }
        const container = element.closest('article') ?? element.parentElement
        const bounds = container?.getBoundingClientRect()
        const left = Math.max(8, bounds?.left ?? 8) + 4
        const right =
            Math.min(
                window.innerWidth - 8,
                bounds?.right ?? window.innerWidth - 8
            ) - 4
        element.style.setProperty(
            '--annotation-max-width',
            `${Math.max(0, right - left)}px`
        )
        const anchor = element.getBoundingClientRect()
        const width = tag.offsetWidth
        const height = tag.offsetHeight
        const fontSize = parseFloat(getComputedStyle(element).fontSize)
        const preferred = element.dataset.position === 'left' ? 'left' : 'right'
        const space = { left: anchor.left - left, right: right - anchor.right }
        const opposite = preferred === 'left' ? 'right' : 'left'
        const side =
            space[preferred] >= width + 12
                ? preferred
                : space[opposite] >= width + 12
                  ? opposite
                  : preferred
        const desiredGap =
            fontSize *
            (element.dataset.line === 'short'
                ? 0.95
                : element.dataset.line === 'long'
                  ? 5.5
                  : 2.5)
        const gap = Math.max(12, Math.min(desiredGap, space[side] - width))
        const naturalLeft =
            side === 'right' ? anchor.right + gap : anchor.left - gap - width
        const fittedLeft = Math.max(left, Math.min(naturalLeft, right - width))
        let top = -height - 14
        // Stack only colliding notes, leaving the words in their original line.
        for (const sibling of container?.querySelectorAll('.annotation-mark') ??
            []) {
            if (sibling === element) break
            const siblingTag = sibling.querySelector('.annotation-mark__tag')
            if (!siblingTag) continue
            const other = siblingTag.getBoundingClientRect()
            if (
                fittedLeft >= other.right + 8 ||
                fittedLeft + width <= other.left - 8
            )
                continue
            const otherTop = other.top - anchor.top
            const otherBottom = other.bottom - anchor.top
            if (top < otherBottom + 8 && top + height > otherTop - 8) {
                top = otherTop - height - 8
            }
        }
        const noteLeft = fittedLeft - anchor.left
        // Point at the phrase's upper edge, never through the body text.
        const targetX = side === 'right' ? Math.max(4, anchor.width - 4) : 4
        const arrowX = targetX - noteLeft
        const arrowY = -top
        const beside =
            side === 'right'
                ? fittedLeft >= anchor.right
                : fittedLeft + width <= anchor.left
        const endX =
            beside && top === -height - 14
                ? side === 'right'
                    ? 3
                    : width - 3
                : width * (side === 'right' ? 0.65 : 0.35)
        const dx = endX - arrowX
        const dy = height - 4 - arrowY
        element.dataset.mobileSide = side
        const values = [
            noteLeft,
            top,
            -top + 5,
            right - left,
            arrowX,
            arrowY,
            Math.hypot(dx, dy),
            (Math.atan2(dy, dx) * 180) / Math.PI,
        ]
        properties.forEach((property, index) =>
            element.style.setProperty(
                property,
                `${values[index]}${index === 7 ? 'deg' : 'px'}`
            )
        )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(tag)
    media.addEventListener('change', measure)
    window.addEventListener('resize', measure)
    measure()
    return () => {
        observer.disconnect()
        media.removeEventListener('change', measure)
        window.removeEventListener('resize', measure)
    }
}

export default function AnnotationMark({
    children,
    ...props
}: ComponentPropsWithoutRef<'span'>) {
    const ref = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (ref.current) return watchMobileAnnotation(ref.current)
    }, [children])
    return (
        <span ref={ref} {...props}>
            {children}
        </span>
    )
}
