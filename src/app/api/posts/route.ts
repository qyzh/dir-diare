import { collectionRoute } from '@/lib/server/http/content-api'
import { postKind } from '@/lib/server/content/posts'

export const { GET, POST } = collectionRoute(postKind)
