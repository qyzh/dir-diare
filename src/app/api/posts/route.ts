import { collectionRoute } from '@/lib/content-api'
import { postKind } from '@/lib/posts'

export const { GET, POST } = collectionRoute(postKind)
