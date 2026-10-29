import { itemRoute } from '@/lib/content-api'
import { tagKind } from '@/lib/tags'

export const { PUT, DELETE } = itemRoute(tagKind)
