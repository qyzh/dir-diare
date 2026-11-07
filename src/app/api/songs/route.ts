import { collectionRoute } from '@/lib/server/http/content-api'
import { songKind } from '@/lib/server/content/songs'

export const { GET, POST } = collectionRoute(songKind)
