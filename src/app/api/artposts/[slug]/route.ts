import { itemRoute } from '@/lib/content-api'
import { artPostKind } from '@/lib/artpost'

export const { GET, PUT, DELETE } = itemRoute(artPostKind)
