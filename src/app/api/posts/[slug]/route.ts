import { itemRoute } from '@/lib/server/http/content-api'
import { postKind } from '@/lib/server/content/posts'

export const { GET, PUT, DELETE } = itemRoute(postKind)
