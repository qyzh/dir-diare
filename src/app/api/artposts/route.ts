import { collectionRoute } from '@/lib/server/http/content-api'
import { artPostKind } from '@/lib/server/content/art-posts'

export const { GET, POST } = collectionRoute(artPostKind)
