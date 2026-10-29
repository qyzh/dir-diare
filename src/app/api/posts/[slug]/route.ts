import { itemRoute } from '@/lib/content-api'
import { postKind } from '@/lib/posts'

export const { GET, PUT, DELETE } = itemRoute(postKind)
