import { itemRoute } from '@/lib/content-api'
import { songKind } from '@/lib/song'

export const { GET, PUT, DELETE } = itemRoute(songKind)
