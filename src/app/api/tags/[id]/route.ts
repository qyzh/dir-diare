import { itemRoute } from '@/lib/content-api'
import { tagKind } from '@/lib/tags'

export const { GET, PUT, DELETE } = itemRoute(tagKind)
