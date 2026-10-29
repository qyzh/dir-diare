import { collectionRoute } from '@/lib/content-api'
import { tagKind } from '@/lib/tags'

export const { GET, POST } = collectionRoute(tagKind)
