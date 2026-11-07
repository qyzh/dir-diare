import { itemRoute } from '@/lib/server/http/content-api'
import { songKind } from '@/lib/server/content/songs'

export const { GET, PUT, DELETE } = itemRoute(songKind)
