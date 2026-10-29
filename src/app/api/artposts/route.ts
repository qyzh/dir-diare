import { collectionRoute } from '@/lib/content-api'
import { artPostKind } from '@/lib/artpost'

export const { GET, POST } = collectionRoute(artPostKind)
