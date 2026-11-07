import { itemRoute } from '@/lib/server/http/content-api'
import { artPostKind } from '@/lib/server/content/art-posts'

export const { GET, PUT, DELETE } = itemRoute(artPostKind)
