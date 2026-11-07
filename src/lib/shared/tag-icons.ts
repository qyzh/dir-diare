import { resolveHugeIcon } from './icon-registry'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'

export function tagIcon(name?: string | null): IconSvgObject {
    return resolveHugeIcon(name)
}
