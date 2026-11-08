import { itemRoute } from '@/lib/server/http/content-api'
import { tagKind } from '@/lib/server/content/tags'

export const { GET, PUT, DELETE } = itemRoute(tagKind)
