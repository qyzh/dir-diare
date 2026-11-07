import { collectionRoute } from '@/lib/server/http/content-api'
import { tagKind } from '@/lib/server/content/tags'

export const { GET, POST } = collectionRoute(tagKind)
