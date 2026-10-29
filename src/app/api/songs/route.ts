import { collectionRoute } from '@/lib/content-api'
import { songKind } from '@/lib/song'

export const { GET, POST } = collectionRoute(songKind)
